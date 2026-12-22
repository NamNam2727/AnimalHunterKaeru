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
      ctx.fillStyle = '#10131a'; ctx.fillRect(0, 0, s, s);
      for (var y = -20; y < s + 30; y += 17) {
        for (var x = -20; x < s + 30; x += 26) {
          var ox = ((y / 17) % 2) * 13;
          var g = ctx.createLinearGradient(x + ox, y, x + ox + 22, y + 36);
          g.addColorStop(0, '#05070b'); g.addColorStop(.45, '#1d2432');
          g.addColorStop(.72, '#2b3850'); g.addColorStop(1, '#090c12');
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.ellipse(x + ox + 13, y + 18, 14, 26, .22, 0, Math.PI * 2); ctx.fill();
          // 羽弁の細い線
          ctx.strokeStyle = 'rgba(150,175,220,.16)'; ctx.lineWidth = 1;
          for (var b = -3; b <= 3; b++) {
            ctx.beginPath();
            ctx.moveTo(x + ox + 13 + b * 2, y + 2);
            ctx.lineTo(x + ox + 13 + b * 4.5, y + 38);
            ctx.stroke();
          }
          ctx.strokeStyle = 'rgba(0,0,0,.55)';
          ctx.beginPath(); ctx.moveTo(x + ox + 13, y); ctx.lineTo(x + ox + 16, y + 42); ctx.stroke();
        }
      }
      // 青紫の構造色の照り
      noise(ctx, s, ['#24365c', '#1c2a4a', '#101826'], 160, 4, 16);
    }, 512),
    scales: canvasTexture(function (ctx, s) {
      ctx.fillStyle = '#3d2c19'; ctx.fillRect(0, 0, s, s);
      for (var y = -16; y < s + 24; y += 21) {
        for (var x = -16; x < s + 24; x += 25) {
          var ox = ((y / 21) % 2) * 12;
          var g = ctx.createRadialGradient(x + ox + 10, y + 6, 2, x + ox + 13, y + 15, 19);
          g.addColorStop(0, '#9a7745'); g.addColorStop(.5, '#6d5230');
          g.addColorStop(.85, '#43301b'); g.addColorStop(1, '#241809');
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.ellipse(x + ox + 13, y + 14, 14, 12, 0, 0, Math.PI); ctx.fill();
          ctx.strokeStyle = 'rgba(15,9,3,.8)'; ctx.lineWidth = 1.6; ctx.stroke();
          // 鱗の稜と照り
          ctx.strokeStyle = 'rgba(230,200,140,.35)'; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(x + ox + 13, y + 3); ctx.lineTo(x + ox + 13, y + 24); ctx.stroke();
          ctx.strokeStyle = 'rgba(255,240,200,.18)';
          ctx.beginPath(); ctx.ellipse(x + ox + 9, y + 9, 6, 4, -.4, 0, Math.PI * 2); ctx.stroke();
        }
      }
      noise(ctx, s, ['#7a2d1d', '#1d150d', '#8a6b3c'], 140, 3, 12);
    }, 512),
    fur: canvasTexture(function (ctx, s) {
      ctx.fillStyle = '#6a5f52'; ctx.fillRect(0, 0, s, s);
      noise(ctx, s, ['#574c42', '#7d7164', '#8b7d6d', '#4d4238'], 700, 3, 12);
      // トラ縞
      ctx.strokeStyle = 'rgba(38,30,23,.6)';
      for (var i = -4; i < 16; i++) {
        ctx.lineWidth = 7 + (i % 3) * 3;
        ctx.beginPath();
        ctx.moveTo(i * 36, -10);
        ctx.bezierCurveTo(i * 36 + 24, s * .3, i * 36 - 16, s * .65, i * 36 + 14, s + 10);
        ctx.stroke();
      }
      // 毛の流れ：一本ずつの細い線
      for (var j = 0; j < 5200; j++) {
        var x = Math.random() * s, y = Math.random() * s;
        var light = Math.random() < .42;
        ctx.strokeStyle = light ? 'rgba(216,200,178,.28)' : 'rgba(30,24,18,.3)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x, y);
        ctx.lineTo(x + (Math.random() - .5) * 5, y + 7 + Math.random() * 11);
        ctx.stroke();
      }
    }, 512),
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
  textures.scales.repeat.set(2.5, 1);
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

  // 球を骨格に沿って変形させる。単なる楕円の組み合わせより生き物らしくなる
  function shaped(r, material, sx, sy, sz, x, y, z, deform) {
    var geo = new THREE.SphereGeometry(r, 36, 26);
    var pos = geo.attributes.position;
    for (var i = 0; i < pos.count; i++) {
      var vx = pos.getX(i) / r, vy = pos.getY(i) / r, vz = pos.getZ(i) / r;
      var d = deform(vx, vy, vz);
      pos.setXYZ(i, d[0] * r, d[1] * r, d[2] * r);
    }
    geo.computeVertexNormals();
    var m = mesh(geo, material, x, y, z);
    m.scale.set(sx, sy, sz);
    return m;
  }
  // 羽毛1枚。軸と羽弁のある細長い形
  function featherBlade(material, len, wid) {
    var f = shaped(.5, material, wid, .07, len, 0, 0, 0, function (x, y, z) {
      var taper = 1 - Math.max(0, z) * .55 - Math.max(0, -z) * .25;
      return [x * taper, y + Math.abs(x) * .18, z];
    });
    return f;
  }

  function featherWing(side) {
    var wing = new THREE.Group();
    var featherMat = mat(0xffffff, { map: textures.feather, roughness: .46, metalness: .18 });
    var covertMat = mat(0x171c26, { roughness: .55, metalness: .14 });
    // 翼の骨格（上腕〜前腕）
    var arm = shaped(.5, featherMat, 1.7, .3, .78, side * .68, .02, .05, function (x, y, z) {
      return [x, y * (1 - Math.abs(x) * .3), z * (1 - Math.max(0, side * x) * .35)];
    });
    wing.add(arm);
    // 雨覆（翼の表面を覆う小さい羽の列）
    for (var row = 0; row < 3; row++) {
      for (var c = 0; c < 7; c++) {
        var cov = featherBlade(row === 0 ? covertMat : featherMat, .62 - row * .1, .3);
        cov.position.set(side * (.35 + c * .21), .1 - row * .045, .28 - row * .3 - c * .035);
        cov.rotation.y = side * (-.5 + c * .06);
        cov.rotation.z = side * -.1;
        wing.add(cov);
      }
    }
    // 風切羽（翼の後縁の長い羽。先端ほど長く、指のように分かれる）
    for (var i = 0; i < 10; i++) {
      var len = .95 + Math.sin(i / 9 * Math.PI * .72) * .75;
      var f = featherBlade(featherMat, len, .34 - i * .012);
      f.position.set(side * (.55 + i * .17), -.04 - i * .014, -.32 - i * .045);
      f.rotation.y = side * (-.62 + i * .085);
      f.rotation.z = side * -.06;
      wing.add(f);
    }
    wing.position.set(side * .4, 1.2, -.02);
    wing.rotation.z = side * -.18;
    return wing;
  }

  function createCrow() {
    var g = new THREE.Group();
    var featherMat = mat(0xffffff, { map: textures.feather, roughness: .44, metalness: .2 });
    var hackleMat = mat(0x12161f, { roughness: .38, metalness: .24 });
    var darkMat = mat(0x0a0c11, { roughness: .34, metalness: .1 });
    // 胴体：胸が張り、尾へ向けて細くなる涙型
    var body = shaped(.72, featherMat, .9, .92, 1.6, 0, .95, -.12, function (x, y, z) {
      var taper = 1 - Math.max(0, -z) * .38;
      return [x * taper, y * taper - Math.max(0, -z) * .16, z];
    });
    body.rotation.x = -.26;
    var chest = shaped(.56, featherMat, .88, 1.02, 1, 0, 1.04, .52, function (x, y, z) {
      return [x * (1 - Math.max(0, y) * .22), y, z * (1 - Math.max(0, -y) * .18)];
    });
    g.add(body, chest);
    // 首の羽毛（カラスの喉元の尖った羽）
    for (var h = 0; h < 14; h++) {
      var ha = (h / 14 - .5) * 1.7;
      var hackle = featherBlade(hackleMat, .5, .16);
      hackle.position.set(Math.sin(ha) * .34, 1.22 - Math.abs(ha) * .12, .78 + Math.cos(ha) * .22);
      hackle.rotation.x = .85; hackle.rotation.z = -ha * .5;
      g.add(hackle);
    }
    // 頭：額が平らで、後頭部が張る。くちばし・目・剛毛は頭のグループに入れて、
    // 蟻浴で頭を下げた時に顔の部品だけ置いていかれないようにする
    var head = new THREE.Group(); head.position.set(0, 1.64, .9);
    var skull = shaped(.42, featherMat, .9, .92, 1.08, 0, 0, 0, function (x, y, z) {
      return [x * (1 - Math.max(0, z) * .2), y * (1 - Math.max(0, y) * .14) + Math.max(0, -z) * .06, z];
    });
    head.add(skull);
    // くちばし：付け根が太く、先が下へ曲がる3段構成
    var beakMat = mat(0x191b20, { roughness: .26, metalness: .06 });
    var beakBase = mesh(new THREE.ConeGeometry(.2, .55, 20), beakMat, 0, -.04, .52);
    beakBase.rotation.x = Math.PI / 2.08; beakBase.scale.set(.68, 1, 1.12);
    var beakMid = mesh(new THREE.ConeGeometry(.135, .5, 18), beakMat, 0, -.09, .88);
    beakMid.rotation.x = Math.PI / 1.94; beakMid.scale.set(.62, 1, 1);
    var beakTip = mesh(new THREE.ConeGeometry(.07, .34, 14), mat(0x0c0d10, { roughness: .2 }), 0, -.18, 1.15);
    beakTip.rotation.x = Math.PI / 1.72; beakTip.scale.set(.6, 1, 1);
    var lowerBeak = mesh(new THREE.ConeGeometry(.12, .82, 16), mat(0x23252c, { roughness: .34 }), 0, -.21, .7);
    lowerBeak.rotation.x = Math.PI / 2.02; lowerBeak.scale.set(.58, 1, .8);
    lowerBeak.name = 'lowerBeak';
    head.add(beakBase, beakMid, beakTip, lowerBeak);
    // 鼻孔を覆う剛毛
    [-1, 1].forEach(function (side) {
      for (var b = 0; b < 5; b++) {
        var bristle = mesh(new THREE.CylinderGeometry(.006, .003, .3, 5), darkMat, side * (.05 + b * .018), .04, .48 + b * .03);
        bristle.rotation.x = Math.PI / 2.35; bristle.rotation.z = side * .18;
        head.add(bristle);
      }
      // 目：濡れた光沢と虹彩の縁
      var eyeRing = ellipsoid(.095, mat(0x2a2e38, { roughness: .5 }), 1, 1, .5, side * .3, .12, .24);
      var eye = ellipsoid(.072, mat(0x1a1208, { roughness: .08, metalness: .1 }), 1, 1, .55, side * .32, .12, .28);
      var glint = ellipsoid(.02, mat(0xd8ecff, { emissive: 0xaaccff, emissiveIntensity: 1 }), 1, 1, .4, side * .35, .17, .34);
      var brow = shaped(.14, hackleMat, 1.3, .34, .6, side * .29, .24, .18, function (x, y, z) { return [x, y, z]; });
      brow.rotation.z = side * -.32;
      head.add(eyeRing, eye, glint, brow);
    });
    g.add(head);
    var wingL = featherWing(-1), wingR = featherWing(1);
    wingL.name = 'wingL'; wingR.name = 'wingR';
    g.add(wingL, wingR);
    // 尾羽：扇形に開く楔型
    for (var i = -4; i <= 4; i++) {
      var tail = featherBlade(featherMat, 1.55 - Math.abs(i) * .1, .3);
      tail.position.set(i * .14, .8, -1.72);
      tail.rotation.y = Math.PI + i * .1;
      tail.rotation.x = -.2;
      g.add(tail);
    }
    // 脚：鱗状の節と、指ごとに分かれた爪。足攻撃で振れるよう付け根を軸にグループ化
    var crowLegs = [];
    [-1, 1].forEach(function (side) {
      var leg = new THREE.Group();
      leg.position.set(side * .3, .62, .3);
      var thigh = shaped(.2, featherMat, .8, 1.25, .95, 0, 0, 0, function (x, y, z) { return [x, y, z]; });
      leg.add(thigh);
      for (var s2 = 0; s2 < 4; s2++) {
        var ring = mesh(new THREE.CylinderGeometry(.052 - s2 * .004, .055 - s2 * .004, .13, 12), darkMat, 0, -.2 - s2 * .12, 0);
        leg.add(ring);
      }
      for (var t = -1; t <= 1; t++) {
        for (var seg2 = 0; seg2 < 3; seg2++) {
          var toe = mesh(new THREE.CylinderGeometry(.03 - seg2 * .006, .034 - seg2 * .006, .17, 9), darkMat,
            t * (.1 + seg2 * .075), -.565, .14 + seg2 * .14);
          toe.rotation.x = Math.PI / 2.15; toe.rotation.z = t * .38;
          leg.add(toe);
        }
        var claw = mesh(new THREE.ConeGeometry(.032, .26, 9), mat(0x060607, { roughness: .18 }), t * .3, -.58, .62);
        claw.rotation.x = Math.PI / 1.85; claw.rotation.z = t * .3;
        leg.add(claw);
      }
      var backToe = mesh(new THREE.CylinderGeometry(.028, .034, .3, 9), darkMat, 0, -.57, -.16);
      backToe.rotation.x = -Math.PI / 2.2;
      leg.add(backToe);
      crowLegs.push(leg);
      g.add(leg);
    });
    g.userData = { wingL: wingL, wingR: wingR, head: head, lowerBeak: lowerBeak, body: body, legs: crowLegs };
    return g;
  }

  function createSnake() {
    var g = new THREE.Group();
    var scaleMat = mat(0xffffff, { map: textures.scales, roughness: .34, metalness: .08 });
    var bellyMat = mat(0xd8c49a, { roughness: .55 });
    var segments = [];
    var N = 30;
    for (var i = 0; i < N; i++) {
      var t = i / (N - 1);
      var r = .35 * (1 - t * .74) + .035;
      // 断面はD型：背中が丸く、腹が平ら
      var seg = shaped(r, scaleMat, 1.14, .78, 1.3, 0, r * .66, -i * .27, function (x, y, z) {
        var yy = y < -.35 ? -.35 + (y + .35) * .35 : y;
        return [x * (1 - Math.max(0, y) * .12), yy, z];
      });
      // 腹板（位置はセグメントの半径に比例させる。絶対値だと体から離れて二重に見える）
      var plate = ellipsoid(r, bellyMat, .92, .3, 1.18, 0, -r * .58, 0);
      plate.castShadow = false;
      seg.add(plate);
      // 背の稜（キール）
      var ridge = ellipsoid(r, scaleMat, .22, .34, 1.22, 0, r * .8, 0);
      ridge.castShadow = false;
      seg.add(ridge);
      seg.userData.index = i;
      segments.push(seg); g.add(seg);
    }
    // 頭：後ろが広く吻が細い三角型。眉の張り出しがある
    var head = new THREE.Group();
    var skull = shaped(.44, scaleMat, 1.12, .6, 1.5, 0, .3, .22, function (x, y, z) {
      var width = 1 - Math.max(0, z) * .42 + Math.max(0, -z) * .1;
      return [x * width, y * (1 - Math.max(0, z) * .25), z];
    });
    var jaw = shaped(.35, bellyMat, .95, .34, 1.35, 0, .1, .28, function (x, y, z) {
      return [x * (1 - Math.max(0, z) * .35), y, z];
    });
    jaw.name = 'jaw';
    head.add(skull, jaw);
    [-1, 1].forEach(function (side) {
      var browRidge = shaped(.16, scaleMat, 1.15, .42, 1.5, side * .27, .52, .42, function (x, y, z) { return [x, y, z]; });
      browRidge.rotation.z = side * -.18; browRidge.rotation.y = side * .25;
      var eye = ellipsoid(.095, mat(0xe0aa22, { roughness: .1, emissive: 0x553300, emissiveIntensity: .4 }), 1, 1.05, .7, side * .31, .44, .52);
      var pupil = ellipsoid(.026, mat(0x050505, { roughness: .1 }), .5, 2, .35, side * .37, .44, .6);
      var glint = ellipsoid(.018, mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: .9 }), 1, 1, .4, side * .35, .51, .62);
      // ピット器官
      var pit = ellipsoid(.05, mat(0x140c05, { roughness: .95 }), 1, 1, .5, side * .22, .3, .84);
      var nostril = ellipsoid(.028, mat(0x1a1208, { roughness: .9 }), 1, 1, .5, side * .13, .38, .92);
      var fang = mesh(new THREE.ConeGeometry(.034, .4, 10), mat(0xf7f0da, { roughness: .22 }), side * .17, .0, .8);
      fang.rotation.x = Math.PI - .18;
      var fang2 = mesh(new THREE.ConeGeometry(.02, .2, 8), mat(0xf7f0da, { roughness: .25 }), side * .24, .02, .62);
      fang2.rotation.x = Math.PI;
      head.add(browRidge, eye, pupil, glint, pit, nostril, fang, fang2);
    });
    // 二又の舌
    var tongue = new THREE.Group(); tongue.name = 'snakeTongue';
    [-1, 1].forEach(function (side) {
      var part = mesh(new THREE.CylinderGeometry(.016, .009, .72, 7), mat(0xc22240, { roughness: .28 }), side * .08, .18, 1.12);
      part.rotation.x = Math.PI / 2.12; part.rotation.z = side * .2;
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
    var furMat = mat(0xffffff, { map: textures.fur, roughness: .88 });
    var darkFur = mat(0x453b32, { roughness: .92 });
    var lightFur = mat(0xa99a86, { roughness: .9 });
    // 胴体：背骨のカーブに沿って、肩と腰で張る
    var body = shaped(.78, furMat, .92, .82, 1.65, 0, 1.05, -.15, function (x, y, z) {
      var waist = 1 - Math.exp(-Math.pow(z * 2.2, 2)) * .12;
      return [x * waist, y * (1 + Math.max(0, y) * .08) - Math.max(0, -y) * .1, z];
    });
    var chest = shaped(.66, furMat, .98, .95, .95, 0, 1.08, .72, function (x, y, z) {
      return [x * (1 - Math.max(0, y) * .18), y, z * (1 - Math.max(0, -y) * .12)];
    });
    var hips = shaped(.68, furMat, 1, .9, .95, 0, 1.08, -.95, function (x, y, z) {
      return [x * (1 + Math.max(0, -z) * .06), y * (1 - Math.max(0, -z) * .1), z];
    });
    g.add(body, chest, hips);
    // 肩甲骨と背中の筋肉の張り
    [-1, 1].forEach(function (side) {
      var shoulder = shaped(.34, furMat, .55, 1.15, 1.05, side * .5, 1.28, .62, function (x, y, z) { return [x, y, z]; });
      shoulder.rotation.z = side * .22; shoulder.rotation.x = -.18;
      var thighMuscle = shaped(.42, furMat, .62, 1.1, 1.15, side * .54, 1.02, -1.0, function (x, y, z) { return [x, y, z]; });
      thighMuscle.rotation.x = .25;
      g.add(shoulder, thighMuscle);
    });
    // 首の毛並み（頬から胸への流れ）
    for (var r2 = 0; r2 < 12; r2++) {
      var ra = (r2 / 12 - .5) * 2.1;
      var ruff = shaped(.2, r2 % 2 ? furMat : lightFur, .55, 1.35, .8, Math.sin(ra) * .52, 1.42 - Math.abs(ra) * .18, 1.02 + Math.cos(ra) * .18,
        function (x, y, z) { return [x * (1 - Math.max(0, -y) * .5), y, z]; });
      ruff.rotation.z = -ra * .55; ruff.rotation.x = .3;
      g.add(ruff);
    }

    var head = new THREE.Group(); head.position.set(0, 1.72, 1.28);
    // 頭蓋：頬骨が張り、額から鼻筋へ落ちる
    var skull = shaped(.52, furMat, 1.04, .9, .94, 0, 0, 0, function (x, y, z) {
      var cheek = 1 + Math.exp(-Math.pow((y + .15) * 2.4, 2)) * .14;
      return [x * cheek * (1 - Math.max(0, z) * .16), y * (1 - Math.max(0, z) * .1), z];
    });
    var muzzle = shaped(.3, lightFur, 1.08, .68, .88, 0, -.17, .42, function (x, y, z) {
      return [x * (1 - Math.max(0, z) * .22), y, z];
    });
    var noseBridge = shaped(.16, furMat, .62, .8, 1.5, 0, .02, .5, function (x, y, z) { return [x, y * (1 - Math.max(0, z) * .3), z]; });
    var nose = shaped(.095, mat(0x9a5560, { roughness: .32 }), 1.3, .72, .55, 0, -.07, .74, function (x, y, z) {
      return [x, y - Math.abs(x) * .25, z];
    });
    var chin = ellipsoid(.13, lightFur, 1, .6, .8, 0, -.38, .5);
    head.add(skull, muzzle, noseBridge, nose, chin);
    // 額の縞模様
    for (var fs = -2; fs <= 2; fs++) {
      var stripe = shaped(.09, darkFur, .42, .3, 1.9, fs * .13, .43 - Math.abs(fs) * .035, .18, function (x, y, z) { return [x, y, z]; });
      stripe.rotation.x = -.42; stripe.rotation.y = fs * .16;
      head.add(stripe);
    }
    var ears = [];
    [-1, 1].forEach(function (side) {
      // 耳：薄い三角形で、先が少し丸い。内耳も同じグループに入れて、
      // 警戒で耳を立てた時に内耳だけ置いていかれないようにする
      var ear = new THREE.Group(); ear.position.set(side * .35, .55, -.03);
      ear.rotation.z = side * -.16; ear.rotation.y = side * .22;
      ear.userData.side = side;
      ears.push(ear);
      var outerEar = shaped(.3, furMat, .95, 1.25, .34, 0, 0, 0, function (x, y, z) {
        return [x * (1 - Math.max(0, y) * .62), y, z * (1 - Math.abs(x) * .3) + Math.max(0, y) * .12];
      });
      var innerEar = shaped(.19, mat(0xc08a8a, { roughness: .75 }), .8, 1.15, .22, 0, -.03, .1, function (x, y, z) {
        return [x * (1 - Math.max(0, y) * .6), y, z];
      });
      ear.add(outerEar, innerEar);
      // 目：アーモンド型、虹彩のグラデーションと縦瞳孔
      var eyeSocket = ellipsoid(.135, darkFur, 1.15, 1.05, .42, side * .25, .13, .44);
      eyeSocket.rotation.z = side * .18;
      var iris = ellipsoid(.108, mat(0x86b832, { roughness: .12, emissive: 0x2a4400, emissiveIntensity: .5 }), 1, 1.12, .42, side * .25, .13, .48);
      var pupil = ellipsoid(.026, mat(0x050505, { roughness: .08 }), .48, 2.2, .3, side * .25, .13, .565);
      var glint = ellipsoid(.022, mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 1 }), 1, 1, .35, side * .21, .2, .58);
      var brow = shaped(.14, darkFur, 1.35, .3, .5, side * .26, .34, .42, function (x, y, z) { return [x, y, z]; });
      brow.rotation.z = side * -.3;
      var fang = mesh(new THREE.ConeGeometry(.034, .34, 10), mat(0xf8f2e2, { roughness: .2 }), side * .16, -.44, .58);
      fang.rotation.x = Math.PI - .12;
      var fangSmall = mesh(new THREE.ConeGeometry(.02, .18, 8), mat(0xf8f2e2, { roughness: .25 }), side * .24, -.4, .5);
      fangSmall.rotation.x = Math.PI;
      head.add(ear, eyeSocket, iris, pupil, glint, brow, fang, fangSmall);
      // ひげの付け根の点と、長いひげ
      for (var w = 0; w < 6; w++) {
        var dot = ellipsoid(.014, darkFur, 1, 1, .5, side * (.14 + (w % 3) * .07), -.16 - Math.floor(w / 3) * .07, .68);
        head.add(dot);
        var whisker = mesh(new THREE.CylinderGeometry(.005, .002, 1.05, 5), mat(0xf0e9da, { roughness: .45 }), side * .66, -.1 + (w - 2.5) * .045, .6);
        whisker.rotation.z = -side * (Math.PI / 2.3 - (w - 2.5) * .07);
        whisker.rotation.y = side * -.32;
        head.add(whisker);
      }
      // 眉ひげ
      var browWhisker = mesh(new THREE.CylinderGeometry(.004, .002, .6, 5), mat(0xf0e9da, { roughness: .45 }), side * .42, .42, .5);
      browWhisker.rotation.z = -side * 1.05; browWhisker.rotation.y = side * -.4;
      head.add(browWhisker);
    });
    g.add(head);

    var legs = [];
    [[-.48, .72], [.48, .72], [-.52, -.92], [.52, -.92]].forEach(function (p, idx) {
      var front = idx < 2;
      var leg = new THREE.Group(); leg.position.set(p[0], .92, p[1]);
      // 上腕・太腿の筋肉
      var upper = shaped(.28, furMat, .8, 1.5, .95, 0, -.26, front ? 0 : -.05, function (x, y, z) {
        return [x * (1 - Math.max(0, -y) * .3), y, z * (1 - Math.max(0, -y) * .22)];
      });
      var lower = shaped(.15, furMat, .85, 2.3, .9, 0, -.66, .04, function (x, y, z) {
        return [x * (1 - Math.max(0, -y) * .25), y, z];
      });
      var paw = shaped(.19, furMat, 1.02, .55, 1.4, 0, -1.02, .15, function (x, y, z) {
        return [x, y * (1 - Math.max(0, z) * .3), z];
      });
      leg.add(upper, lower, paw);
      // 前脚の縞
      if (front) {
        for (var ls = 0; ls < 2; ls++) {
          var legStripe = ellipsoid(.16, darkFur, .95, .32, .95, 0, -.52 - ls * .24, .03);
          leg.add(legStripe);
        }
      }
      // 指の分かれ目と爪
      for (var c = -1; c <= 1; c++) {
        var toePad = ellipsoid(.075, lightFur, .9, .5, 1.15, c * .11, -1.05, .34);
        leg.add(toePad);
        var claw = mesh(new THREE.ConeGeometry(.027, .27, 9), mat(0xefe6d2, { roughness: .18 }), c * .11, -1.06, .52);
        claw.rotation.x = Math.PI / 1.82;
        leg.add(claw);
      }
      leg.userData.index = idx;
      legs.push(leg); g.add(leg);
    });

    // 尻尾：付け根が太く、先へ細くなり、縞の輪がある
    var tail = new THREE.Group(); tail.name = 'tail';
    var tailSegs = [];
    for (var i = 0; i < 11; i++) {
      var tr = .155 - i * .008;
      var seg = shaped(tr, i % 3 === 2 || i > 8 ? darkFur : furMat, .88, .88, 1.55, 0, i * .13, -i * .19,
        function (x, y, z) { return [x, y, z]; });
      tailSegs.push(seg); tail.add(seg);
    }
    tail.position.set(0, 1.28, -1.58);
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
