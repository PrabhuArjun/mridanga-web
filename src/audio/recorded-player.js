// Cancellable preload for /eight/. The existing core owns its generator, audio
// clock, queue, pause position and counters; this wrapper only gates activation.
export function recordedPlayer(core, engine, { onNotice = () => {}, onState = () => {} } = {}) {
  let generation = 0;
  let pending = null;
  const api = {
    async play(run) {
      api.stop('restart');
      const own = ++generation;
      pending = { run, resuming: false };
      onState();
      try {
        // prepare() requests resume synchronously during this user gesture.
        const report = await engine.prepare(run);
        if (own !== generation) return 'cancelled';
        engine.useRecordings(report);
        onNotice(report);
        if (own !== generation) return 'cancelled';
        pending = null;
        core.play(run);
        onState();
        return 'started';
      } catch (error) {
        if (own !== generation) return 'cancelled';
        pending = null;
        run.onFinish?.('failed');
        onNotice(null, error);
        onState();
        return 'failed';
      }
    },
    async resume() {
      if (!core.paused || pending) return 'cancelled';
      const own = ++generation;
      pending = { resuming: true };
      onState();
      try {
        await engine.ready();
        if (own !== generation) return 'cancelled';
        pending = null;
        core.resume();
        onState();
        return 'started';
      } catch (error) {
        if (own !== generation) return 'cancelled';
        pending = null;
        onNotice(null, error);
        onState();
        return 'failed';
      }
    },
    pause() {
      if (pending) {
        if (pending.resuming) { generation++; pending = null; onState(); }
        else api.stop('pause');
        return true;
      }
      return core.pause();
    },
    stop(reason = 'stop') {
      generation++;
      const previous = pending;
      pending = null;
      engine.stopTails();
      core.stop(reason);
      if (previous && !previous.resuming) previous.run.onFinish?.(reason);
      onState();
    },
    get starting() { return Boolean(pending); },
    get playing() { return Boolean(pending) || core.playing; },
    get paused() { return core.paused; },
    get mode() { return pending?.run?.mode ?? core.mode; },
  };
  return api;
}
