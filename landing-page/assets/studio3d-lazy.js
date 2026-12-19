/* Studio3D lazy loader (temp page). Same API as studio3d.js, but nothing 3D is loaded or built
   until a canvas comes near the screen: three.js and studio3d.js are fetched on first need, and
   each viewer is created when its own canvas is within 300px of the viewport. Calls made before
   that are queued and replayed. Hidden canvases (e.g. other hero styles) never load. */
(function(){
  var THREE_URL = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
  var S3_URL = (document.currentScript && document.currentScript.src || '').replace(/studio3d-lazy\.js(\?.*)?$/, 'studio3d.js') || 'assets/studio3d.js';
  var ENV_NAMES = ['studio', 'city', 'dawn', 'sunset', 'night', 'warehouse'];
  var METHODS = ['setColors', 'setCushion', 'setTrim', 'setText', 'setExplode', 'setYaw', 'setSpin', 'setEnv', 'onFrame'];
  var lazy, ready;

  function script(src){
    return new Promise(function(ok, fail){
      var s = document.createElement('script');
      s.src = src; s.async = true; s.onload = ok; s.onerror = fail;
      document.head.appendChild(s);
    });
  }
  function engine(){
    if (!ready) ready = (window.THREE ? Promise.resolve() : script(THREE_URL))
      .then(function(){ return script(S3_URL); })
      .then(function(){ var real = window.Studio3D; window.Studio3D = lazy; return real; });
    return ready;
  }

  lazy = function(canvas, o){
    if (!canvas) return null;
    var real = null, queue = [], started = false;
    var proxy = {
      envs: ENV_NAMES.slice(),
      project: function(name){ return real ? real.project(name) : { x:-9999, y:-9999, facing:-1 }; },
      get explode(){ return real ? real.explode : 0; }
    };
    METHODS.forEach(function(m){
      proxy[m] = function(){ if (real) return real[m].apply(real, arguments); queue.push([m, arguments]); };
    });
    function boot(){
      if (started) return; started = true;
      engine().then(function(make){
        real = make ? make(canvas, o) : null;
        if (real) queue.forEach(function(c){ real[c[0]].apply(real, c[1]); });
        queue = null;
        canvas.classList.add('s3-ready');
      }).catch(function(){ started = false; });
    }
    if ('IntersectionObserver' in window){
      var io = new IntersectionObserver(function(es){
        if (es.some(function(e){ return e.isIntersecting; })){ io.disconnect(); boot(); }
      }, { rootMargin:'300px 0px' });
      io.observe(canvas);
    } else boot();
    return proxy;
  };
  window.Studio3D = lazy;
})();
