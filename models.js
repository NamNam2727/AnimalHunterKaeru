// models.js - ANIMAL HUNTER かえる 3Dモデル生成
// カエルは少し可愛いめ、天敵はリアル寄りで凶悪に。
(function () {
  'use strict';

  function canvasTexture(draw, size) {
    var c = document.createElement('canvas');
    c.width = c.height = size || 256;
    var ctx = c.getContext('2d');
    draw(ctx, c.width);
    var tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function noise(ctx, size, colors, count, minR, maxR) {
    for (var i = 0; i < count; i++) {
      ctx.fillStyle = colors[Math.floor(Math.random() * colors.length)];
      ctx.globalAlpha = 0.12 + Math.random() * 0.35;
      var r = minR + Math.random() * (maxR - minR);
      ctx.beginPath();
      ctx.ellipse(Math.random() * size, Math.random() * size, r, r * (0.4 + Math.random() * 0.8), Math.random() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  var textures = {
    grass: canvasTexture(function (ctx, s) {
      ctx.fillStyle = '#2d5a27'; ctx.fillRect(0, 0, s, s);
      noise(ctx, s, ['#1d421c', '#3f7434', '#59883d', '#244f24'], 900, 2, 9);
      ctx.strokeStyle = 'rgba(120,180,80,.35)';
      for (var i = 0; i < 500; i++) {
        var x = Math.random() * s, y = Math.random() * s;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (Math.random() - .5) * 5, y - 4 - Math.random() * 7); ctx.stroke();
      }
    }),
    mud: canvasTexture(function (ctx, s) {
      ctx.fillStyle = '#4a3826'; ctx.fillRect(0, 0, s, s);
      noise(ctx, s, ['#33261a', '#5d4830', '#6d5838', '#2b1f16'], 500, 4, 18);
    }),
    feather: canvasTexture(function (ctx, s) {
      ctx.fillStyle = '#111318'; ctx.fillRect(0, 0, s, s);
      for (var y = 0; y < s; y += 9) {
        for (var x = 0; x < s; x += 14) {
          var g = ctx.createLinearGradient(x, y, x + 12, y + 18);
          g.addColorStop(0, '#05070a'); g.addColorStop(.55, '#232936'); g.addColorStop(1, '#0a0d13');
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.ellipse(x + 7, y + 9, 7, 13, .25, 0, Math.PI * 2); ctx.fill();
        }
      }
      noise(ctx, s, ['#31405c', '#101820'], 120, 2, 7);
    }),
    scales: canvasTexture(function (ctx, s) {
      ctx.fillStyle = '#4b3a24'; ctx.fillRect(0, 0, s, s);
      for (var y = -10; y < s + 20; y += 17) {
        for (var x = -10; x < s + 20; x += 20) {
          var ox = ((y / 17) % 2) * 10;
          var g = ctx.createRadialGradient(x + ox + 8, y + 5, 2, x + ox + 10, y + 12, 15);
          g.addColorStop(0, '#8a6b3c'); g.addColorStop(.65, '#5b4527'); g.addColorStop(1, '#2e2114');
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.ellipse(x + ox + 10, y + 11, 11, 9, 0, 0, Math.PI); ctx.fill();
          ctx.strokeStyle = 'rgba(20,12,5,.65)'; ctx.stroke();
        }
      }
      noise(ctx, s, ['#7a2d1d', '#1d150d'], 90, 3, 10);
    }),
    fur: canvasTexture(function (ctx, s) {
      ctx.fillStyle = '#6d6258'; ctx.fillRect(0, 0, s, s);
      noise(ctx, s, ['#574c42', '#7d7164', '#8b7d6d'], 500, 3, 10);
      ctx.strokeStyle = 'rgba(35,28,22,.55)'; ctx.lineWidth = 5;
      for (var i = -4; i < 12; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 28, 0);
        ctx.bezierCurveTo(i * 28 + 18, s * .3, i * 28 - 12, s * .65, i * 28 + 10, s);
        ctx.stroke();
      }
      ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(210,195,175,.22)';
      for (var j = 0; j < 900; j++) {
        var x = Math.random() * s, y = Math.random() * s;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (Math.random() - .5) * 4, y + 5 + Math.random() * 7); ctx.stroke();
      }
    }),
    bark: canvasTexture(function (ctx, s) {
      ctx.fillStyle = '#4b3524'; ctx.fillRect(0, 0, s, s);
      noise(ctx, s, ['#2f2016', '#65492e', '#775638'], 350, 3, 13);
      ctx.strokeStyle = 'rgba(20,12,7,.6)';
      for (var i = 0; i < 55; i++) {
        var x = Math.random() * s;
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.bezierCurveTo(x + 9, s * .3, x - 8, s * .7, x + 4, s); ctx.stroke();
      }
    })
  };
  textures.grass.repeat.set(10, 10);
  textures.scales.repeat.set(3, 1);
  textures.fur.repeat.set(2, 2);

  function mat(color, opts) {
    opts = opts || {};
    return new THREE.MeshStandardMaterial(Object.assign({ color: color, roughness: .78, metalness: .02 }, opts));
  }
  function mesh(geo, material, x, y, z) {
    var m = new THREE.Mesh(geo, material);
    m.position.set(x || 0, y || 0, z || 0);
    m.castShadow = true; m.receiveShadow = true;
    return m;
  }
  function ellipsoid(r, material, sx, sy, sz, x, y, z) {
    var m = mesh(new THREE.SphereGeometry(r, 28, 20), material, x, y, z);
    m.scale.set(sx, sy, sz);
    return m;
  }

  var frogStyles = {
    ama:   { body: 0x58c94e, belly: 0xf4ffd8, accent: 0x2f7d35, scale: .72, rough: .45, spots: 0 },
    tono:  { body: 0x69a83e, belly: 0xf7f3cf, accent: 0x24351d, scale: .92, rough: .55, spots: 18 },
    hiki:  { body: 0x8a6b45, belly: 0xd9c49a, accent: 0x5d4630, scale: 1.08, rough: .95, spots: 10 },
    ushi:  { body: 0x4f7d3a, belly: 0xe9e4bd, accent: 0x2c4d28, scale: 1.34, rough: .62, spots: 8 }
  };

  function createFrog(kind) {
    var st = frogStyles[kind] || frogStyles.ama;
    var g = new THREE.Group();
    var bodyMat = mat(st.body, { roughness: st.rough });
    var bellyMat = mat(st.belly, { roughness: .7 });
    var accentMat = mat(st.accent, { roughness: .8 });

    var body = ellipsoid(.62, bodyMat, 1, .78, 1.12, 0, .48, -.05);
    var belly = ellipsoid(.5, bellyMat, .82, .62, .95, 0, .38, .18);
    var head = ellipsoid(.5, bodyMat, 1.08, .72, .88, 0, .78, .42);
    g.add(body, belly, head);

    // 大きな目（可愛いめ）
    [-1, 1].forEach(function (side) {
      var eyeBase = ellipsoid(.19, bodyMat, 1, 1, 1, side * .31, 1.08, .58);
      var white = ellipsoid(.145, mat(0xffffff, { roughness: .25 }), 1, 1.08, .72, side * .31, 1.12, .72);
      var pupil = ellipsoid(.075, mat(0x111111, { roughness: .18 }), 1, 1.25, .45, side * .31, 1.13, .84);
      var hi = ellipsoid(.028, mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: .7 }), 1, 1, .4, side * .28, 1.19, .9);
      g.add(eyeBase, white, pupil, hi);
      // ほっぺ
      var cheek = ellipsoid(.11, mat(0xffa9a3, { transparent: true, opacity: .55, roughness: 1 }), 1, .55, .35, side * .48, .72, .72);
      g.add(cheek);
    });

    // 口
    var mouth = mesh(new THREE.TorusGeometry(.24, .018, 8, 24, Math.PI), mat(0x24401f), 0, .68, .86);
    mouth.rotation.z = Math.PI; mouth.rotation.x = -.15;
    g.add(mouth);

    // 鳴嚢（長押しで膨らむ）
    var throat = ellipsoid(.27, mat(0xfff6c9, { transparent: true, opacity: .92, roughness: .5 }), 1, .75, .8, 0, .48, .68);
    throat.name = 'throat'; throat.scale.multiplyScalar(.35);
    g.add(throat);

    // 前脚と指
    [-1, 1].forEach(function (side) {
      var arm = mesh(new THREE.CylinderGeometry(.09, .11, .52, 12), bodyMat, side * .48, .32, .42);
      arm.rotation.z = side * .35; arm.rotation.x = -.25;
      g.add(arm);
      for (var i = -1; i <= 1; i++) {
        var toe = mesh(new THREE.CylinderGeometry(.035, .045, .28, 8), bodyMat, side * .58 + i * .09, .07, .72);
        toe.rotation.x = Math.PI / 2.25; toe.rotation.z = i * .25;
        var pad = ellipsoid(.055, bellyMat, 1, .55, 1, side * .58 + i * .13, .045, .86);
        g.add(toe, pad);
      }
      // 後脚（折りたたみ）
      var thigh = ellipsoid(.34, bodyMat, .72, .72, 1.35, side * .58, .38, -.28);
      thigh.rotation.y = side * .28;
      var foot = ellipsoid(.2, bodyMat, .65, .28, 1.55, side * .66, .1, .18);
      g.add(thigh, foot);
      for (var j = -1; j <= 1; j++) {
        var btoe = mesh(new THREE.CylinderGeometry(.032, .042, .34, 8), bodyMat, side * .66 + j * .1, .055, .58);
        btoe.rotation.x = Math.PI / 2.15; btoe.rotation.z = j * .3;
        g.add(btoe);
      }
    });

    // 種ごとの模様・質感
    if (kind === 'ama') {
      [-1, 1].forEach(function (side) {
        var stripe = ellipsoid(.16, accentMat, .28, .5, 1.7, side * .5, .86, .35);
        g.add(stripe);
      });
    }
    for (var s = 0; s < st.spots; s++) {
      var a = Math.random() * Math.PI * 2, r = .18 + Math.random() * .34;
      var spot = ellipsoid(.06 + Math.random() * .07, accentMat, 1, .28, 1, Math.cos(a) * r, .88 + Math.random() * .12, -.15 + Math.sin(a) * r * 1.15);
      g.add(spot);
    }
    if (kind === 'hiki') {
      for (var b = 0; b < 46; b++) {
        var ba = Math.random() * Math.PI * 2, br = Math.random() * .48;
        var bump = ellipsoid(.045 + Math.random() * .05, accentMat, 1, .75, 1, Math.cos(ba) * br, .78 + Math.random() * .28, -.08 + Math.sin(ba) * br);
        g.add(bump);
      }
      [-1, 1].forEach(function (side) {
        var gland = ellipsoid(.17, mat(0xa88458, { roughness: 1 }), .75, .65, 1.45, side * .48, .93, .28);
        g.add(gland);
      });
    }
    if (kind === 'ushi') {
      [-1, 1].forEach(function (side) {
        var ear = mesh(new THREE.CircleGeometry(.2, 24), accentMat, side * .55, .88, .42);
        ear.rotation.y = side * Math.PI / 2;
        g.add(ear);
      });
    }

    // 舌
    var tongue = mesh(new THREE.CylinderGeometry(.045, .075, 1, 10), mat(0xe85d75, { roughness: .35 }), 0, .66, .9);
    tongue.name = 'tongue'; tongue.visible = false;
    var tongueTip = ellipsoid(.11, mat(0xf2788c, { roughness: .3 }), 1.25, .55, 1.25, 0, .66, .9);
    tongueTip.name = 'tongueTip'; tongueTip.visible = false;
    g.add(tongue, tongueTip);

    g.scale.setScalar(st.scale);
    g.userData = { kind: kind, throat: throat, tongue: tongue, tongueTip: tongueTip, body: body, head: head };
    return g;
  }

  function featherWing(side) {
    var wing = new THREE.Group();
    var featherMat = mat(0xffffff, { map: textures.feather, roughness: .58, metalness: .12 });
    var arm = ellipsoid(.55, featherMat, 1.65, .28, .72, side * .72, 0, 0);
    wing.add(arm);
    for (var i = 0; i < 9; i++) {
      var len = 1.15 - i * .055;
      var f = ellipsoid(.16, featherMat, len * 2.2, .1, .42, side * (1.05 + i * .12), -.03 - i * .012, -.28 + i * .11);
      f.rotation.y = side * (-.18 + i * .055);
      f.rotation.z = side * -.08;
      wing.add(f);
    }
    wing.position.set(side * .42, 1.18, -.05);
    wing.rotation.z = side * -.18;
    return wing;
  }

  function createCrow() {
    var g = new THREE.Group();
    var featherMat = mat(0xffffff, { map: textures.feather, roughness: .52, metalness: .16 });
    var darkMat = mat(0x090b10, { roughness: .42, metalness: .12 });
    var body = ellipsoid(.72, featherMat, .92, .88, 1.55, 0, .95, -.1);
    body.rotation.x = -.28;
    var chest = ellipsoid(.55, featherMat, .9, 1, 1, 0, 1.02, .55);
    var head = ellipsoid(.42, featherMat, .92, .9, 1.05, 0, 1.62, .88);
    g.add(body, chest, head);

    // 鋭いくちばし
    var beak = mesh(new THREE.ConeGeometry(.19, 1.05, 18), mat(0x15171c, { roughness: .3, metalness: .08 }), 0, 1.55, 1.62);
    beak.rotation.x = Math.PI / 2.12; beak.scale.set(.72, 1, 1);
    var lowerBeak = mesh(new THREE.ConeGeometry(.13, .78, 14), mat(0x22242a, { roughness: .38 }), 0, 1.42, 1.48);
    lowerBeak.rotation.x = Math.PI / 2.05; lowerBeak.scale.set(.65, 1, 1);
    lowerBeak.name = 'lowerBeak';
    g.add(beak, lowerBeak);

    [-1, 1].forEach(function (side) {
      var eye = ellipsoid(.075, mat(0x050505, { roughness: .12 }), 1, 1, .55, side * .31, 1.74, 1.16);
      var glint = ellipsoid(.018, mat(0xbfe3ff, { emissive: 0x88bbff, emissiveIntensity: .8 }), 1, 1, .4, side * .34, 1.78, 1.22);
      var brow = ellipsoid(.13, darkMat, 1.25, .32, .55, side * .3, 1.86, 1.08);
      brow.rotation.z = side * -.35;
      g.add(eye, glint, brow);
    });

    var wingL = featherWing(-1), wingR = featherWing(1);
    wingL.name = 'wingL'; wingR.name = 'wingR';
    g.add(wingL, wingR);

    // 尾羽
    for (var i = -3; i <= 3; i++) {
      var tail = ellipsoid(.15, featherMat, .48, .09, 2.5, i * .13, .78, -1.55);
      tail.rotation.y = i * .09; tail.rotation.x = .22;
      g.add(tail);
    }
    // 脚と爪
    [-1, 1].forEach(function (side) {
      var leg = mesh(new THREE.CylinderGeometry(.055, .045, .72, 10), darkMat, side * .3, .36, .28);
      g.add(leg);
      for (var t = -1; t <= 1; t++) {
        var toe = mesh(new THREE.CylinderGeometry(.025, .035, .42, 8), darkMat, side * .3 + t * .13, .06, .55);
        toe.rotation.x = Math.PI / 2.2; toe.rotation.z = t * .35;
        var claw = mesh(new THREE.ConeGeometry(.035, .22, 8), mat(0x050505, { roughness: .25 }), side * .3 + t * .2, .045, .82);
        claw.rotation.x = Math.PI / 2;
        g.add(toe, claw);
      }
    });
    g.userData = { wingL: wingL, wingR: wingR, head: head, lowerBeak: lowerBeak, body: body };
    return g;
  }

  function createSnake() {
    var g = new THREE.Group();
    var scaleMat = mat(0xffffff, { map: textures.scales, roughness: .48, metalness: .05 });
    var bellyMat = mat(0xcbb98d, { roughness: .72 });
    var segments = [];
    var N = 30;
    for (var i = 0; i < N; i++) {
      var t = i / (N - 1);
      var r = .34 * (1 - t * .72) + .04;
      var seg = ellipsoid(r, i % 5 === 4 ? bellyMat : scaleMat, 1.12, .72, 1.25, 0, r * .68, -i * .27);
      seg.userData.index = i;
      segments.push(seg); g.add(seg);
    }
    // 頭部は先頭セグメントの前に置く
    var head = new THREE.Group();
    var skull = ellipsoid(.42, scaleMat, 1.05, .62, 1.45, 0, .28, .25);
    var jaw = ellipsoid(.34, bellyMat, .92, .34, 1.3, 0, .1, .3);
    jaw.name = 'jaw';
    head.add(skull, jaw);
    [-1, 1].forEach(function (side) {
      var eye = ellipsoid(.09, mat(0xd8a928, { roughness: .18, emissive: 0x442a00, emissiveIntensity: .35 }), 1, 1, .65, side * .3, .43, .55);
      var pupil = ellipsoid(.025, mat(0x050505), .55, 1.8, .35, side * .36, .43, .62);
      // ピット器官
      var pit = ellipsoid(.045, mat(0x120b06, { roughness: .9 }), 1, 1, .5, side * .24, .3, .82);
      var fang = mesh(new THREE.ConeGeometry(.035, .34, 8), mat(0xf5efdc, { roughness: .3 }), side * .18, .02, .78);
      fang.rotation.x = Math.PI;
      head.add(eye, pupil, pit, fang);
    });
    // 二又の舌
    var tongue = new THREE.Group(); tongue.name = 'snakeTongue';
    [-1, 1].forEach(function (side) {
      var part = mesh(new THREE.CylinderGeometry(.018, .012, .62, 6), mat(0xb51f35, { roughness: .35 }), side * .07, .18, 1.05);
      part.rotation.x = Math.PI / 2.15; part.rotation.z = side * .16;
      tongue.add(part);
    });
    head.add(tongue);
    head.position.set(0, .08, .35);
    g.add(head);
    g.userData = { segments: segments, head: head, jaw: jaw, tongue: tongue };
    return g;
  }

  function createCat() {
    var g = new THREE.Group();
    var furMat = mat(0xffffff, { map: textures.fur, roughness: .92 });
    var darkFur = mat(0x4d443c, { roughness: .95 });
    var body = ellipsoid(.78, furMat, .92, .82, 1.65, 0, 1.05, -.15);
    var chest = ellipsoid(.66, furMat, .98, .95, .95, 0, 1.08, .72);
    var hips = ellipsoid(.68, furMat, 1, .9, .95, 0, 1.08, -.95);
    g.add(body, chest, hips);

    var head = new THREE.Group(); head.position.set(0, 1.72, 1.28);
    var skull = ellipsoid(.52, furMat, 1.02, .88, .92, 0, 0, 0);
    var muzzle = ellipsoid(.3, mat(0x9a8b7c, { roughness: .9 }), 1.05, .68, .85, 0, -.16, .42);
    var nose = ellipsoid(.09, mat(0x8e4a52, { roughness: .45 }), 1.25, .65, .55, 0, -.08, .72);
    head.add(skull, muzzle, nose);
    var ears = [];
    [-1, 1].forEach(function (side) {
      var ear = mesh(new THREE.ConeGeometry(.24, .55, 4), furMat, side * .34, .52, -.02);
      ear.userData.side = side;
      ears.push(ear);
      ear.rotation.z = side * -.18; ear.rotation.y = Math.PI / 4; ear.scale.z = .48;
      var innerEar = mesh(new THREE.ConeGeometry(.13, .34, 4), mat(0xb77d7d, { roughness: .8 }), side * .34, .5, .08);
      innerEar.rotation.z = side * -.18; innerEar.rotation.y = Math.PI / 4; innerEar.scale.z = .3;
      var eye = ellipsoid(.11, mat(0x7fae2e, { roughness: .15, emissive: 0x1d3300, emissiveIntensity: .45 }), 1, 1.15, .45, side * .24, .12, .46);
      var pupil = ellipsoid(.025, mat(0x050505), .55, 2.1, .3, side * .24, .12, .55);
      var brow = ellipsoid(.14, darkFur, 1.3, .3, .45, side * .25, .31, .43);
      brow.rotation.z = side * -.28;
      var fang = mesh(new THREE.ConeGeometry(.035, .3, 8), mat(0xf7f1df, { roughness: .3 }), side * .16, -.42, .58);
      fang.rotation.x = Math.PI;
      head.add(ear, innerEar, eye, pupil, brow, fang);
      // ひげ
      for (var w = 0; w < 4; w++) {
        var whisker = mesh(new THREE.CylinderGeometry(.006, .003, .85, 4), mat(0xe8e2d4, { roughness: .6 }), side * .58, -.12 + w * .055, .58);
        whisker.rotation.z = side * (Math.PI / 2.25 - w * .09);
        whisker.rotation.y = side * -.25;
        head.add(whisker);
      }
    });
    g.add(head);

    var legs = [];
    [[-.48, .72], [.48, .72], [-.52, -.92], [.52, -.92]].forEach(function (p, idx) {
      var leg = new THREE.Group(); leg.position.set(p[0], .92, p[1]);
      var upper = ellipsoid(.27, furMat, .78, 1.45, .9, 0, -.28, 0);
      var lower = mesh(new THREE.CylinderGeometry(.13, .11, .72, 12), furMat, 0, -.68, .03);
      var paw = ellipsoid(.19, furMat, 1, .55, 1.35, 0, -1.02, .14);
      leg.add(upper, lower, paw);
      for (var c = -1; c <= 1; c++) {
        var claw = mesh(new THREE.ConeGeometry(.028, .24, 8), mat(0xe9e2cf, { roughness: .3 }), c * .1, -1.04, .42);
        claw.rotation.x = Math.PI / 2;
        leg.add(claw);
      }
      leg.userData.index = idx;
      legs.push(leg); g.add(leg);
    });

    // 尻尾
    var tail = new THREE.Group(); tail.name = 'tail';
    var tailSegs = [];
    for (var i = 0; i < 9; i++) {
      var seg = ellipsoid(.14 - i * .006, i > 6 ? darkFur : furMat, .85, .85, 1.5, 0, i * .14, -i * .2);
      tailSegs.push(seg); tail.add(seg);
    }
    tail.position.set(0, 1.25, -1.55);
    g.add(tail);
    g.userData = { head: head, legs: legs, tail: tail, tailSegs: tailSegs, body: body, chest: chest, hips: hips, ears: ears };
    return g;
  }

  function createEnvironment() {
    var g = new THREE.Group();
    var ground = mesh(new THREE.CircleGeometry(19, 64), mat(0xffffff, { map: textures.grass, roughness: 1 }), 0, 0, 0);
    ground.rotation.x = -Math.PI / 2; ground.castShadow = false;
    g.add(ground);

    // 泥水（体温を誤魔化せる）
    var mudPuddles = [];
    [[-6.5, 3.5, 2.5], [6.8, -2.5, 2.9], [1.5, -8.5, 2.2]].forEach(function (p) {
      var mud = mesh(new THREE.CircleGeometry(p[2], 36), mat(0xffffff, { map: textures.mud, roughness: .35, metalness: .05 }), p[0], .025, p[1]);
      mud.rotation.x = -Math.PI / 2; mud.castShadow = false;
      var shine = mesh(new THREE.CircleGeometry(p[2] * .72, 36), mat(0x6d7f72, { transparent: true, opacity: .32, roughness: .08, metalness: .25 }), p[0], .04, p[1]);
      shine.rotation.x = -Math.PI / 2; shine.castShadow = false;
      g.add(mud, shine);
      mudPuddles.push({ x: p[0], z: p[1], r: p[2] });
    });

    // 岩・倒木・草むら
    var rockMat = mat(0x6f6a61, { roughness: 1 });
    [[-9, -5, 1.3], [9.5, 5, 1.6], [-4, 9, 1], [5, 9.5, 1.2], [11, -7, 1.1]].forEach(function (p) {
      var rock = ellipsoid(p[2], rockMat, 1.25, .62, .95, p[0], p[2] * .35, p[1]);
      rock.rotation.y = Math.random() * Math.PI;
      g.add(rock);
    });
    var log = mesh(new THREE.CylinderGeometry(.42, .5, 4.6, 14), mat(0xffffff, { map: textures.bark, roughness: 1 }), -8.5, .42, 7.5);
    log.rotation.z = Math.PI / 2; log.rotation.y = .5;
    g.add(log);

    var grassMat = mat(0x3f7d33, { roughness: 1 });
    var grassMat2 = mat(0x5b9a42, { roughness: 1 });
    for (var i = 0; i < 260; i++) {
      var a = Math.random() * Math.PI * 2, r = 3 + Math.random() * 15;
      var blade = mesh(new THREE.ConeGeometry(.045, .55 + Math.random() * .65, 5), Math.random() < .5 ? grassMat : grassMat2, Math.cos(a) * r, .3, Math.sin(a) * r);
      blade.rotation.z = (Math.random() - .5) * .45;
      blade.castShadow = false;
      g.add(blade);
    }
    // 周囲の木
    for (var t = 0; t < 18; t++) {
      var ta = t / 18 * Math.PI * 2 + Math.random() * .2;
      var tr = 20 + Math.random() * 5;
      var trunk = mesh(new THREE.CylinderGeometry(.32, .55, 5.5, 10), mat(0xffffff, { map: textures.bark, roughness: 1 }), Math.cos(ta) * tr, 2.6, Math.sin(ta) * tr);
      var crown = ellipsoid(2.2 + Math.random(), mat(0x244d26, { roughness: 1 }), 1, 1.25, 1, Math.cos(ta) * tr, 6.2, Math.sin(ta) * tr);
      g.add(trunk, crown);
    }
    g.userData = { mudPuddles: mudPuddles };
    return g;
  }

  window.AHModels = {
    createFrog: createFrog,
    createCrow: createCrow,
    createSnake: createSnake,
    createCat: createCat,
    createEnvironment: createEnvironment,
    textures: textures
  };
})();
