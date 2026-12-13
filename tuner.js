"use strict";

window.Tuner = (() => {
  const reference = 440;
  const noteNames = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
  const minimumHz = 55;
  const maximumHz = 1500;

  const nameOf = midi => noteNames[Music.pc(midi)];

  function describe(frequency) {
    const exact = 69 + 12 * Math.log2(frequency / reference);
    const midi = Math.round(exact);
    return {
      note: nameOf(midi),
      octave: Math.floor(midi / 12) - 1,
      cents: Math.round(100 * (exact - midi)) || 0,
      midi,
    };
  }

  function createDetector(sampleRate, frameSize) {
    const stride = Math.max(1, Math.floor(sampleRate / 11000));
    const rate = sampleRate / stride;
    const samples = new Float32Array(Math.floor(frameSize / stride));
    const minLag = Math.max(2, Math.floor(rate / (maximumHz * 3)));
    const maxLag = Math.ceil(rate / minimumHz);
    const differences = new Float64Array(maxLag + 2);
    const windowSize = samples.length - maxLag - 1;
    const span = Math.min(windowSize * stride - 2, Math.round(0.047 * sampleRate));

    return frame => {
      if (windowSize <= maxLag) return null;
      let sum = 0;
      let squares = 0;
      for (let i = 0; i < samples.length; i++) {
        let sample = 0;
        for (let offset = 0; offset < stride; offset++) sample += frame[i * stride + offset];
        sample /= stride;
        samples[i] = sample;
        sum += sample;
        squares += sample * sample;
      }
      const mean = sum / samples.length;
      if (squares / samples.length - mean * mean < 0.0012 ** 2) return null;

      // YIN's cumulative mean-normalized difference separates periods from noise.
      let running = 0;
      for (let lag = 1; lag <= maxLag + 1; lag++) {
        let distance = 0;
        for (let i = 0; i < windowSize; i++) {
          const delta = samples[i] - samples[i + lag];
          distance += delta * delta;
        }
        running += distance;
        differences[lag] = running > 0 ? distance * lag / running : 1;
      }

      let period = 0;
      for (let lag = minLag; lag <= maxLag; lag++) {
        if (differences[lag] < 0.18 && differences[lag] <= differences[lag - 1] && differences[lag] <= differences[lag + 1]) {
          period = lag;
          break;
        }
      }
      if (!period) return null;
      // Refine at the original sample rate so upper notes keep cent precision.
      const distanceAt = lag => {
        let distance = 0;
        for (let i = 0; i < span; i++) {
          const delta = frame[i] - frame[i + lag];
          distance += delta * delta;
        }
        return distance;
      };
      function refine(around) {
        const approximate = Math.round(around);
        let bestLag = approximate;
        let center = distanceAt(bestLag);
        for (let lag = approximate - stride; lag <= approximate + stride; lag++) {
          const distance = distanceAt(lag);
          if (distance < center) {
            bestLag = lag;
            center = distance;
          }
        }
        const previous = distanceAt(bestLag - 1);
        const next = distanceAt(bestLag + 1);
        const curvature = previous - 2 * center + next;
        const slope = (next - previous) / 2;
        const adjustment = curvature > 0 ? Math.max(-0.5, Math.min(0.5, -slope / curvature)) : 0;
        return { lag:bestLag + adjustment, cost:center + slope * adjustment + curvature * adjustment ** 2 / 2 };
      }

      const first = refine(stride * period);
      let best = first;
      // A pickup can emphasize the second or third harmonic over the fundamental.
      const energy = (squares / samples.length - mean * mean) * span;
      for (const multiple of [2, 3]) {
        const guess = multiple * first.lag;
        if (guess > sampleRate / minimumHz) break;
        const candidate = refine(guess);
        if ((best.cost - candidate.cost) / energy > 0.035) best = candidate;
      }
      const hz = sampleRate / best.lag;
      return hz >= minimumHz && hz <= maximumHz ? hz : null;
    };
  }

  function problem(error) {
    switch (error.name) {
      case "NotAllowedError":
      case "SecurityError":
        return "Доступ к аудиовходу закрыт. Разреши микрофон для сайта в настройках браузера и попробуй снова.";
      case "NotFoundError":
      case "OverconstrainedError":
        return "Аудиовход не найден. Подключи микрофон или интерфейс и попробуй снова.";
      case "NotReadableError":
      case "AbortError":
        return "Не удалось прочитать аудиовход. Проверь подключение и попробуй снова.";
      default:
        return "Не удалось включить аудиовход. Попробуй открыть сайт в отдельной вкладке браузера.";
    }
  }

  function create(onState, onPitch, initialDevice = "", onLevel = () => {}) {
    let generation = 0;
    let stream, context;
    let probe;
    let discovery = 0;
    let source;
    let filter;
    let timer;
    let recent = [];
    let misses = 0;
    const state = {
      phase:"idle", error:"", inputs:[], device:initialDevice, reading:null,
      finding:false, discoveryError:"",
    };

    function detachDetector() {
      clearInterval(timer);
      source?.disconnect();
      filter?.disconnect();
      source = filter = undefined;
      recent = [];
      misses = 0;
      state.reading = null;
    }

    function release() {
      detachDetector();
      stream?.getTracks().forEach(track => track.stop());
      stream = context = undefined;
    }

    function update(phase, error = "") {
      state.phase = phase;
      state.error = error;
      onState();
    }

    function cancelDiscovery() {
      discovery++;
      probe?.getTracks().forEach(track => track.stop());
      probe = undefined;
      state.finding = false;
    }

    function stop() {
      generation++;
      cancelDiscovery();
      release();
      update("idle");
    }

    async function findInputs(devices, token) {
      try {
        const list = await devices.enumerateDevices();
        if (generation !== token) return;
        state.inputs = inputChoices(list);
        onState();
      } catch {
        // The current input works even when the browser hides device names.
      }
    }

    function inputChoices(list) {
      return list.filter(device => device.kind === "audioinput" && device.deviceId && !["default","communications"].includes(device.deviceId));
    }

    async function discover(requestAccess = false) {
      const devices = navigator.mediaDevices;
      if (!devices?.enumerateDevices || state.finding || state.phase === "loading") return;
      const token = ++discovery;
      if (requestAccess) {
        state.finding = true;
        state.discoveryError = "";
        onState();
      }
      let opened;
      try {
        let inputs = inputChoices(await devices.enumerateDevices());
        if (token !== discovery) return;
        if (requestAccess && state.phase !== "listening" && !inputs.some(input => input.label)) {
          opened = await devices.getUserMedia({audio:true,video:false});
          if (token !== discovery) return;
          probe = opened;
          inputs = inputChoices(await devices.enumerateDevices());
        }
        if (token === discovery) state.inputs = inputs;
      } catch (error) {
        if (token === discovery && requestAccess) state.discoveryError = problem(error);
      } finally {
        if (opened && (probe === opened || token !== discovery)) opened.getTracks().forEach(track => track.stop());
        if (probe === opened) probe = undefined;
        if (token === discovery) {
          state.finding = false;
          onState();
        }
      }
    }

    // Keep a single authorised stream; each exercise owns only its analysis nodes.
    function attachDetector() {
      const mode = state.mode;
      if (!mode) return;
      const audio = context;
      const analyser = audio.createAnalyser();
      const timed = mode === "changes";
      const chordMode = timed || mode === "chord" || mode === "input-chord";
      analyser.fftSize = Math.min(32768, 2 ** Math.ceil(Math.log2(audio.sampleRate * (chordMode ? 0.26 : 0.08))));
      source = audio.createMediaStreamSource(stream);
      filter = audio.createBiquadFilter();
      filter.type = "highpass";
      filter.frequency.value = 37;
      source.connect(filter).connect(analyser);

      const meter = mode.startsWith("input-") ? new Float32Array(analyser.fftSize) : null;
      function readLevel() {
        if (!meter) return;
        analyser.getFloatTimeDomainData(meter);
        let peak = 0;
        for (const sample of meter) peak = Math.max(peak,Math.abs(sample));
        onLevel(peak);
      }
      function attackAnalyser() {
        const attacks = audio.createAnalyser();
        attacks.fftSize = 1024;
        attacks.smoothingTimeConstant = 0;
        filter.connect(attacks);
        return attacks;
      }

      if (chordMode) {
        analyser.smoothingTimeConstant = 0;
        const spectrum = new Float32Array(analyser.frequencyBinCount);
        const identify = ChordListener.create(audio.sampleRate, analyser.fftSize);
        if (timed) {
          const attacks = attackAnalyser();
          const levels = new Float32Array(attacks.frequencyBinCount);
          const tracker = ChordChanges.tracker(audio.sampleRate,attacks.fftSize);
          let lastSpectrum = -Infinity;
          timer = setInterval(() => {
            const time = audio.currentTime;
            attacks.getFloatFrequencyData(levels);
            tracker.listen(time,levels);
            if (time - lastSpectrum < 0.045) return;
            lastSpectrum = time;
            analyser.getFloatFrequencyData(spectrum);
            const attack = tracker.identify(time,identify(spectrum));
            if (attack) onPitch(attack);
          }, 17);
        } else {
          let previous = null, consecutive = 0;
          timer = setInterval(() => {
            readLevel();
            analyser.getFloatFrequencyData(spectrum);
            const chord = identify(spectrum);
            consecutive = chord === previous ? consecutive + 1 : 1;
            previous = chord;
            if (consecutive < 3) return;
            state.reading = chord ? {chord} : null;
            onPitch(state.reading);
          }, 85);
        }
      } else {
        const frame = new Float32Array(analyser.fftSize);
        const detect = createDetector(audio.sampleRate, frame.length);
        if (mode === "score" || mode === "input-note") {
          const attacks = attackAnalyser();
          const levels = new Float32Array(attacks.frequencyBinCount);
          const tracker = ChordChanges.createAttackTracker(audio.sampleRate,attacks.fftSize,{
            minimumAge:frame.length/audio.sampleRate*0.86,repeats:2,riseRatio:1.55,
          });
          let lastRead = -Infinity;
          timer = setInterval(() => {
            const time = audio.currentTime;
            attacks.getFloatFrequencyData(levels);
            tracker.listen(time,levels);
            if (time-lastRead < 0.029) return;
            lastRead = time;
            readLevel();
            analyser.getFloatTimeDomainData(frame);
            const hz = detect(frame);
            const pitch = hz ? describe(hz) : null;
            const hit = tracker.identify(time,pitch?.midi ?? null);
            if (hit && pitch) onPitch({...pitch,time:hit.time});
          },16);
        } else timer = setInterval(() => {
          analyser.getFloatTimeDomainData(frame);
          const hz = detect(frame);
          if (hz) {
            misses = 0;
            if (recent.length && Math.abs(Math.log2(hz / recent.at(-1))) * 1200 > 105) recent = [];
            recent.push(hz);
            if (recent.length > 3) recent.shift();
            if (recent.length >= 2) {
              const sorted = [...recent].sort((a, b) => a - b);
              state.reading = describe(sorted.length === 2 ? Math.sqrt(sorted[0] * sorted[1]) : sorted[1]);
              onPitch(state.reading);
            }
          } else if (++misses >= 3 && (recent.length || state.reading)) {
            recent = [];
            state.reading = null;
            onPitch(null);
          }
        }, 55);
      }
    }

    function setMode(mode) {
      if (state.mode === mode) return;
      state.mode = mode;
      if (state.phase !== "listening") return;
      detachDetector();
      try { attachDetector(); }
      catch (error) {
        generation++;
        release();
        update("error",problem(error));
      }
    }

    async function start(device = state.device, mode = "note") {
      const devices = navigator.mediaDevices;
      if (!devices?.getUserMedia) {
        update("error", "Аудиовход недоступен. Открой сайт по HTTPS в браузере.");
        return;
      }

      const token = ++generation;
      cancelDiscovery();
      release();
      state.device = device;
      state.mode = mode;
      update("loading");
      const audioReady = Music.ready().catch(() => null);
      try {
        const captured = await devices.getUserMedia({
          audio: {
            echoCancellation: false,
            autoGainControl: false,
            noiseSuppression: false,
            ...(device ? {deviceId:{exact:device}} : {}),
          },
          video: false,
        });
        if (token !== generation) {
          captured.getTracks().forEach(track => track.stop());
          return;
        }
        stream = captured;
        const audio = await audioReady;
        if (token !== generation) return;
        if (!audio) throw new Error("Audio context unavailable");
        context = audio;
        attachDetector();

        for (const track of stream.getAudioTracks()) {
          track.addEventListener("ended", () => {
            if (token !== generation) return;
            generation++;
            release();
            update("error", "Аудиовход отключился. Подключи устройство и включи аудиовход снова.");
          }, {once:true});
        }
        update("listening");
        void findInputs(devices, token);
      } catch (error) {
        if (token !== generation) return;
        release();
        if (error.name === "NotFoundError" || error.name === "OverconstrainedError") state.device = "";
        update("error", problem(error));
      }
    }

    function select(device) {
      state.device = device;
      if (state.phase === "listening") void start(device,state.mode);
      else onState();
    }

    return {state, start, stop, select, discover, setMode};
  }

  return {describe, nameOf, createDetector, create};
})();
