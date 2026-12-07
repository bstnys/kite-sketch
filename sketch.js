// 연 — 바람이 밀면 실을 당긴다. 바람이 당기면 실을 밀어낸다. 연이 난다.
// 점 하나(연)와 선 하나(실). 바람은 멈추지 않고 세기와 방향이 천천히 바뀐다.
// 연이 머무는 곳은 바람이 밀어내는 힘과 실이 당기는 힘이 맞서는 자리다.
// 바람이 셀수록 연은 하늘 높이 서고 실은 팽팽해진다. 바람이 잦아들면 실이 처지며 내려앉는다.
//
// 인터랙션
//  · 마우스 누르고 있기   : 실을 감는다(당긴다) → 연이 바람을 더 받아 오른다. 떼면 실이 풀린다.
//  · 스페이스 누르고 있기 : 바람이 잦아들며 힘을 모은다 → 떼면 누른 시간만큼 센 돌풍
//  · 연이 지나간 길이 옅게 쌓인다
//  · 화면을 흐르는 옅은 결 = 바람. 흐르는 방향이 바람 방향, 빠르고 길고 진할수록 센 바람

let hand, kite, vel, len, maxLen, minLen;
let windT = 0, gust = 0, gustTarget = 0, spaceStart = null;
let tensionS = 0;
let trail, tail = [], streaks = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  init();
}

function init() {
  hand = createVector(width * 0.5, height - 2); // 연 고정점: 화면 맨 아래 가운데
  maxLen = min(width, height) * 0.75; minLen = maxLen * 0.3; len = maxLen * 0.8;
  kite = createVector(hand.x + len * 0.6, hand.y - len * 0.7);
  vel = createVector(0, 0);
  trail = createGraphics(width, height); trail.clear();
  tail = []; for (let i = 0; i < 14; i++) tail.push(kite.copy());
  streaks = [];
  for (let i = 0; i < 90; i++) streaks.push({ x: random(width), y: random(height), k: random(0.6, 1.4), o: random(1000) });
}

// 바람: 노이즈로 세기·방향이 끊김 없이 바뀜 (대체로 오른쪽)
function windAt(t) {
  let s = 0.35 + noise(t) * 0.9;
  let a = map(noise(t + 100), 0, 1, -0.4, 0.2);
  return p5.Vector.fromAngle(a).mult(s);
}

function draw() {
  background(20);
  windT += 0.004;

  // 스페이스: 누르는 동안 바람이 잦아들고, 떼면 모은 만큼 돌풍
  let calm = spaceStart !== null ? min((millis() - spaceStart) / 1500, 1) : 0;
  gust = lerp(gust, gustTarget, 0.04);
  gustTarget *= 0.985;
  let wind = windAt(windT).mult((1 - 0.85 * calm) * (1 + gust));

  // 실 감기/풀기 (부드럽게)
  len = constrain(len + (mouseIsPressed ? -2.2 : 0.9), minLen, maxLen);

  // 연이 머무는 자리: 실 길이만큼 떨어진 원 위, 바람이 셀수록 높은 각도
  let ws = wind.mag() * (mouseIsPressed ? 1.35 : 1);
  let elev = constrain(map(ws, 0.1, 1.6, radians(8), radians(68)), radians(4), radians(80));
  let ang = -elev + (noise(windT * 3 + 50) - 0.5) * 0.3;
  let target = createVector(hand.x + cos(ang) * len, hand.y + sin(ang) * len);

  // 그 자리를 관성 있게 따라간다 → 끊김 없이 오르고 내려앉는다
  vel.add(p5.Vector.sub(target, kite).mult(0.012));
  vel.add(createVector(noise(windT * 8) - 0.5, noise(windT * 8 + 9) - 0.5).mult(0.25 * ws));
  vel.mult(0.9);
  kite.add(vel);
  kite.x = constrain(kite.x, 10, width - 10);
  kite.y = constrain(kite.y, 10, height - 10);

  // 실의 팽팽함: 바람이 셀수록 팽팽, 약하면 느슨
  let dist = p5.Vector.dist(kite, hand);
  let tension = constrain(map(ws, 0.1, 1.4, 0, 3) + max(0, dist - len) * 0.05, 0, 4);
  tensionS = lerp(tensionS, tension, 0.06);

  // 바람의 결: 바람 방향으로 흐르고, 셀수록 빠르고 길고 진하다
  let wmag = wind.mag();
  for (let st of streaks) {
    // 결마다 조금씩 다른 난류
    let turb = (noise(st.o, windT * 6) - 0.5) * 0.6;
    let dir = p5.Vector.fromAngle(wind.heading() + turb);
    let v = dir.copy().mult(wmag * 9 * st.k + 0.3);
    st.x += v.x; st.y += v.y;
    if (st.x > width + 60) { st.x = -60; st.y = random(height); }
    if (st.x < -60) { st.x = width + 60; st.y = random(height); }
    if (st.y > height + 60) { st.y = -60; st.x = random(width); }
    if (st.y < -60) { st.y = height + 60; st.x = random(width); }
    let L = 6 + wmag * 40 * st.k;
    stroke(255, constrain(10 + wmag * 45, 10, 90)); strokeWeight(1);
    line(st.x, st.y, st.x - dir.x * L, st.y - dir.y * L);
  }

  // 지나간 길
  trail.stroke(255, 10); trail.strokeWeight(1);
  trail.point(kite.x, kite.y);
  image(trail, 0, 0);

  // 실: 팽팽하면 곧고, 느슨하면 처진다
  let sag = map(tensionS, 0, 3, dist * 0.18, 2, true);
  noFill(); stroke(220); strokeWeight(1);
  beginShape();
  for (let i = 0; i <= 30; i++) {
    let u = i / 30;
    vertex(lerp(hand.x, kite.x, u), lerp(hand.y, kite.y, u) + sin(u * PI) * sag);
  }
  endShape();

  // 꼬리: 연을 따라 늦게 흔들린다
  tail[0] = kite.copy();
  for (let i = 1; i < tail.length; i++) {
    let t = p5.Vector.add(tail[i - 1], createVector(wind.x * 6, 4 + wind.y * 6)); // 꼬리도 바람 부는 쪽으로 날린다
    tail[i].lerp(t, 0.35);
  }
  stroke(235, 160); beginShape();
  for (let p of tail) vertex(p.x, p.y);
  endShape();

  // 연: 실 방향으로 기우는 마름모 하나
  push(); translate(kite.x, kite.y);
  rotate(atan2(kite.y - hand.y, kite.x - hand.x) + HALF_PI * 0.6);
  stroke(240); strokeWeight(1.4); fill(20);
  quad(0, -13, 8, 0, 0, 15, -8, 0);
  pop();

  // 손
  noStroke(); fill(240); circle(hand.x, hand.y, 4);

  if (spaceStart !== null) {
    let sec = (millis() - spaceStart) / 1000;
    fill(255, 160); textSize(13);
    text("바람을 모으는 중 " + sec.toFixed(1) + "초 → 돌풍 ×" + (1 + chargeToGust(sec)).toFixed(2), 16, 28);
  }
}

function chargeToGust(sec) { return min(sec * 0.6, 2.0); }

function keyPressed() { if (key === ' ') { if (spaceStart === null) spaceStart = millis(); return false; } }
function keyReleased() {
  if (key === ' ' && spaceStart !== null) {
    gustTarget = chargeToGust((millis() - spaceStart) / 1000);
    spaceStart = null;
    return false;
  }
}

// 창 크기가 바뀌어도 처음부터 다시 시작하지 않고 이어간다
function windowResized() {
  let ow = width, oh = height;
  resizeCanvas(windowWidth, windowHeight);
  if (ow === width && oh === height) return;
  let kx = width / ow, ky = height / oh;
  hand.set(width * 0.5, height - 2);
  kite.x *= kx; kite.y *= ky;
  for (let p of tail) { p.x *= kx; p.y *= ky; }
  for (let st of streaks) { st.x *= kx; st.y *= ky; }
  let s = min(width, height) / min(ow, oh);
  maxLen *= s; minLen *= s; len *= s;
  let ng = createGraphics(width, height); ng.clear(); ng.image(trail, 0, 0, width, height); trail.remove(); trail = ng;
}
