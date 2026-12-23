(function () {
  var audio = document.getElementById('bgm');
  var btn = document.getElementById('music-toggle');
  var hint = document.getElementById('music-hint');
  if (!audio || !btn) return;

  var playing = false;

  function setPlaying(p) {
    playing = p;
    btn.classList.toggle('is-playing', p);
    btn.setAttribute('aria-pressed', String(p));
    btn.setAttribute('aria-label', p ? '暂停背景音乐' : '播放背景音乐');
  }

  function showHint() {
    if (!hint) return;
    hint.classList.add('is-visible');
    clearTimeout(showHint._t);
    showHint._t = setTimeout(function () {
      hint.classList.remove('is-visible');
    }, 3600);
  }

  btn.addEventListener('click', function () {
    if (playing) {
      audio.pause();
      return;
    }
    var p = audio.play();
    if (p && p.catch) {
      p.catch(function () { showHint(); });
    }
  });

  audio.addEventListener('play', function () { setPlaying(true); });
  audio.addEventListener('pause', function () { setPlaying(false); });
  audio.addEventListener('error', function () { setPlaying(false); showHint(); });
})();
