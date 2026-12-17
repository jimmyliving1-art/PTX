// Game Variables & Scene Setup
let scene, camera, renderer, clock;
// 🌌 ALAG VOID har map ke liye (Jimmy: 'editor aur baqi sare map ek alag
// alag void me honge naki ek me') — WorldX arena + mountains/trees/sun
// sab worldGroup me hain; editor aur custom maps me ye group chhupa
// rehta hai, sirf WorldX game me dikhta hai. Editor/custom map ke blocks
// editorGroup me hain, wo sirf editor/custom-map me dikhta hai.
let worldGroup = null;
let moveForward = false, moveBackward = false, moveLeft = false, moveRight = false;
let isCrouching = false;
let canJump = true; // true se shuru (spawn landing nahi — pehle jump karo, phir bhop).
let velocity = new THREE.Vector3();
// 🌬️ AIR GLIDE — hawa me momentum. W + jump ke baad sab chhor do to banda
// seedha neeche nahi girta, thoda agy glide karta hai (lambi chhalang).
const AIR_GLIDE_DECAY = 0.25; // har second velocity 0.25x (glide ahista khatam)
let airVel = new THREE.Vector3(); // hawa me horizontal momentum (x, z)
let jumpDir = new THREE.Vector3(); // 🎯 Jump ke waqt ki direction (world space, locked) — hawa me wahi direction.
const AIR_STEER = 0.15; // Hawa me abhi ki keys sirf halka sa (15%) nudge — direction jump ke waqt lock hoti hai.
let dashDir = new THREE.Vector3(); // ⚡ Dash ki direction (world space, E dabate waqt lock).
let dashUntil = 0; // Dash kab khatam (ms).
let dashCooldownUntil = 0; // Agla dash kab (cooldown).
const DASH_SPEED = 22; // Dash ki speed (normal 8 se ~2.75x).
const DASH_DURATION_MS = 200; // Dash kitni der (0.2s).
const DASH_COOLDOWN_MS = 1500; // Dash ke baad 1.5s wait.
// 💪 PUSHUPS (P dabaye rakho) — banda pushups lagata hai, gun gayab;
// P choro to gun wapis aur banda khada. Doosre players ko bhi dikhta hai
// (server se isDoingPushups sync hota hai).
let isDoingPushups = false;
let pushupPhase = 0; // Pushup up/down rhythm.
// 🚀 BHOP / FORWARD LAUNCH (Kirka-style) — pehle jump karo, zameen par land
// ho, phir foran Shift dabao + choro + jump dabao = forward launch.
// Moon jump (upar) nahi — W daba ke Shift+Space = bht agy (physics force).
// Land karne ke baad 300ms me Shift dabana hai, phir Shift chorne ke
// baad 250ms me jump dabana hai. Har landing par dobara kar sakte ho.
let lastGoodPos = null;      // 🛡️ Aakhri achi jagah (block ke andar nahi) — andar ghus jao to wapas yahin.
let bhopLandUntil = 0;       // Land karne ke baad Shift dabane ka window (ms).
let bhopTapArmed = false;    // Land ke foran baad Shift daba tha (tap armed).
let bhopJumpUntil = 0;       // Shift chorne ke baad jump dabane ka window (ms).
let bhopArmTime = 0;         // Shift kab daba tha (bhop arm ka waqt).
let bhopBoostUntil = 0;      // 🚀 Launch ke baad forward push ka waqt.
const GRAVITY = 28.7; // Girne ki speed (pehle 28.0 — 0.7 badhai, thodi tez).
const JUMP_VELOCITY = 9.8; // Normal jump (pehle 9.5 — thodi si unchi, ~1.67 block).
const BHOP_LAND_WINDOW_MS = 300; // Land ke baad Shift dabane ka time.
const BHOP_JUMP_WINDOW_MS = 250; // Shift chorne ke baad jump dabane ka time.
const BHOP_BOOST_MS = 500; // Launch ke baad forward push kitni der (ms).
const BHOP_BOOST_MULT = 2.2; // Launch ke baad speed kitni (2.2x — halka sa aur agy).

// Player Controls & Stats
let playerHeight = 1.62; 
let targetPlayerHeight = 1.62;
let isLocked = false;
let pitch = 0, yaw = 0;

let myHealth = 100;
let myKills = 0;
let myDeaths = 0;
let matchTimerString = "10:00";
// 🏁 MATCH STATS + REWARDS — is match ke kills/deaths/shots (accuracy),
// aur pending rewards (XP/coins). Rewards sirf match end par save hote
// hain; beech me match chhor diya (EXIT/disconnect) to pending zaya.
// (TDZ: ye lets file ke upar hain — init() jaldi chalta hai.)
let matchKills = 0, matchDeaths = 0; // is match ke kills/deaths (results panel)
let matchShots = 0, matchHits = 0; // accuracy: shots fired / hits
let matchPendingXP = 0, matchPendingCoins = 0; // match ke rewards — match end par save
let matchResultsOpen = false; // results panel khula hai?
let matchResultsData = null; // server se aaya leaderboard
let myMatchStats = null; // apne match ke stats (panel ke liye, server board aane se pehle)
let matchResultsTimer = null; // ⏳ Results panel ka 10s countdown (phir auto-lobby)
let matchResultsCountdown = 10;
let myTeam = null; // 🔵🔴 Server ki di hui team ('blue'/'red') — 5v5 balance server karta hai.
let isParkourMap = false; // 🏃 Parkour map (PARKOUR section ya checkpoint/finish flag wala) — sirf knife, damage 0.
let matchRewardsCommitted = false; // Match end rewards save ho gaye? (panel EXIT par dobara nahi)
// 🔥 Multi-kill chain — 5s ke andar dobara kill to chain barhe:
// 1st kill 15, double kill 30, triple kill 45, quad kill 60...
let killChain = 0, lastKillAt = 0;
const KILL_CHAIN_WINDOW_MS = 5000;
// 🔍 MATCHMAKING — PLAY dabao to SEARCHING chale (internet ke hisab se),
// phir MATCH FOUND aaye, phir game start ho.
let matchmakingActive = false; // searching chal rahi hai?
let matchmakingCancelled = false; // cancel dabadiya?
let matchmakingName = ''; // kis naam se match dhoond rahe hain
const MATCHMAKING_MIN_MS = 2500; // kam se kam 2.5s searching dikhe
const MATCHMAKING_FOUND_MS = 1000; // MATCH FOUND 1s dikhe
let isDeadLocal = false;
let playerName = "Player";
let gameStarted = false;

// 🆔 PLAYER ID + 🌍 W.W.P — har player ki alag 6-digit NUMERIC ID (# ke saath,
// sirf numbers, jaise #483920), per-account save (skin ki tarah).
// W.W.P (World Wide Players) admin panel me online players dikhte hain.
// (TDZ: ye lets file ke upar hain — init() jaldi chalta hai.)
let myPlayerId = '';
let myPlayerIdAccount = ''; // kis account ki ID myPlayerId me hai (account badle to dobara load karo)
let wwpPlayers = []; // server se aayi online players ki list
let wwpSearchText = '';
let currentGooglePhotoURL = '';
// 👑 ADMIN — W.W.P player popup (Ban/Disable/Gift) + banned/disabled flags.
let wwpPopupKey = null; // kis player ka popup khula hai (regKey)
let pendingWWPRemove = null; // W.W.P se nikalne ki confirm — { key, name, playerId }
let amBanned = false; // admin ne mujhe ban kiya hai
let amDisabled = false; // admin ne mujhe disable kiya hai
// 👥 FRIENDS — doston ki list + friend requests (server se aati hain).
let friendsOpen = false; // Friends panel khula hai?
let friendsList = []; // mere friends [{key,name,playerId,pfp,online,inGame}]
let pendingRemoveFriend = null; // Remove confirm popup me kis ko remove karna hai.
// 💬 FRIEND CHAT — har friend se private baat. History localStorage me
// (per-account + friend key), server sirf live deliver karta hai.
let friendChatKey = null; // kis friend se chat khuli hai (regKey)
let friendChatName = '';
let friendChatPid = '';
let friendChatMessages = {}; // key -> [{fromKey, fromName, text, time, mine}]
let friendChatUnread = {}; // key -> na parhe messages ki ginti
let friendChatPendingTimer = null; // send ka jawab na aaye to warning (server purana / dost ki app.js purani)
// 👥 SHARED LOBBY — dost ki lobby me khada hona (apna character beech me,
// dost ka side pe). lobbyHostKey = kis ki lobby me ho (null = apni khud ki).
let lobbyMembers = []; // lobby group ke doosre members [{key,name,playerId,pfp,skin,gun1,ready}]
let lobbyHostKey = null;
let lobbyYouAreHost = false;
let lobbySideChars = {}; // key -> {group, nameTag}
// ✅ READY — lobby me PLAY ke liye sab ready hone chahiye (agar aur log bhi hain).
let myReady = false;
let partyPlayPending = false;
const LOBBY_SIDE_X = [1.33, -1.5, 3.0, -3.0, 4.5, -4.5]; // side characters ki jagah (beech me apna).
const LOBBY_SIDE_Z = [-1.02, 0, 0, 0, 0, 0]; // side characters ki aage/peeche jagah (Jimmy ka default, 2026-11-17).
// 👥 SIDE CHARACTER EDIT (admin only) — side character ki size/turn/position.
// Jimmy (admin) inhe theek karke COPY SIDE LAYOUT se bhejega, main default kar dunga.
const DEFAULT_SIDE_CHAR_SIZE = 0.7; // Jimmy ka default (2026-11-17)
const DEFAULT_SIDE_CHAR_TURN = 0.45; // beech ki taraf murna (radian) — Jimmy ka default (2026-11-17)
let sideCharSize = DEFAULT_SIDE_CHAR_SIZE;
let sideCharTurn = DEFAULT_SIDE_CHAR_TURN;
let sideCharDragging = null; // {slot, startX, startZ, startPlaneX, startPlaneZ, moved}
let sideCharDragWired = false;
let friendRequests = []; // mujhe aayi requests [{key,name,playerId,pfp,online}]
let friendsTab = 'friends'; // kaunsa tab dikhe: 'friends' ya 'requests'

// ⭐ LEVEL SYSTEM — Kill = 100 XP, Death = 10 XP. Level N se N+1 ke liye
// 100*N XP chahiye (L1->2: 100, L2->3: 200, L3->4: 300...). XP har
// account ke liye alag save hoti hai (skin wali key jaisi).
// 💰 COINS: Kill = 100, Death = 10, Level-up bonus = 500.
// 💎 DIAMONDS: Level-up par 5 milte hain. Dono bhi per-account save hote hain.
let totalXP = 0;
let totalLifetimeKills = 0;
let totalCoins = 0;
let totalDiamonds = 0;
function xpKey() { return (typeof skinAccountId !== 'undefined' && skinAccountId) ? ('pointerx_xp_' + skinAccountId) : 'pointerx_xp_v1'; }
function coinsKey() { return (typeof skinAccountId !== 'undefined' && skinAccountId) ? ('pointerx_coins_' + skinAccountId) : 'pointerx_coins_v1'; }
function diamondsKey() { return (typeof skinAccountId !== 'undefined' && skinAccountId) ? ('pointerx_diamonds_' + skinAccountId) : 'pointerx_diamonds_v1'; }
function xpForLevel(level) { return 100 * Math.max(1, level); }
function levelFromXP(xp) {
    let level = 1, remaining = Math.max(0, xp || 0);
    while (remaining >= xpForLevel(level)) { remaining -= xpForLevel(level); level++; }
    return { level, xpIntoLevel: remaining, xpNeeded: xpForLevel(level) };
}
function loadXP() {
    try {
        totalXP = parseInt(localStorage.getItem(xpKey()), 10);
        if (isNaN(totalXP) || totalXP < 0) totalXP = 0;
        totalLifetimeKills = parseInt(localStorage.getItem(xpKey() + '_kills'), 10);
        if (isNaN(totalLifetimeKills) || totalLifetimeKills < 0) totalLifetimeKills = 0;
        totalCoins = parseInt(localStorage.getItem(coinsKey()), 10);
        if (isNaN(totalCoins) || totalCoins < 0) totalCoins = 0;
        totalDiamonds = parseInt(localStorage.getItem(diamondsKey()), 10);
        if (isNaN(totalDiamonds) || totalDiamonds < 0) totalDiamonds = 0;
    } catch (e) { totalXP = 0; totalLifetimeKills = 0; totalCoins = 0; totalDiamonds = 0; }
}
function saveXP() {
    try { localStorage.setItem(xpKey(), String(totalXP)); localStorage.setItem(xpKey() + '_kills', String(totalLifetimeKills)); localStorage.setItem(coinsKey(), String(totalCoins)); localStorage.setItem(diamondsKey(), String(totalDiamonds)); } catch (e) {}
}
function awardCoins(amount) { totalCoins += amount; saveXP(); updateLevelDisplay(); }
function awardDiamonds(amount) { totalDiamonds += amount; saveXP(); updateLevelDisplay(); }
function awardXP(amount) {
    const before = levelFromXP(totalXP).level;
    totalXP += amount;
    saveXP();
    const after = levelFromXP(totalXP).level;
    if (after > before) onLevelUp(after);
    updateLevelDisplay();
}
function onLevelUp(newLevel) {
    // Level-up bonus: 500 coins + 5 diamonds (har level ke liye).
    totalCoins += 500;
    totalDiamonds += 5;
    saveXP();
    const msg = `LEVEL UP! You are now Level ${newLevel}! (+500 coins, +5 diamonds)`;
    try { if (typeof lobbyToast === 'function') lobbyToast(msg); } catch (e) {}
    try { if (gameStarted && typeof showGameNotification === 'function') showGameNotification(msg); } catch (e) {}
}
function updateLevelDisplay() {
    if (typeof document === 'undefined') return;
    const info = levelFromXP(totalXP);
    const lvlEl = document.getElementById('lobby-level-num');
    if (lvlEl) lvlEl.textContent = info.level;
    const fillEl = document.getElementById('lobby-xp-fill');
    if (fillEl) fillEl.style.width = Math.min(100, Math.round((info.xpIntoLevel / info.xpNeeded) * 100)) + '%';
    const txtEl = document.getElementById('lobby-xp-text');
    if (txtEl) txtEl.textContent = `${info.xpIntoLevel} / ${info.xpNeeded}`;
    const killsEl = document.getElementById('lobby-total-kills');
    if (killsEl) killsEl.textContent = totalLifetimeKills;
    const coinsEl = document.getElementById('lobby-coins-num');
    if (coinsEl) coinsEl.textContent = totalCoins;
    const diaEl = document.getElementById('lobby-diamonds-num');
    if (diaEl) diaEl.textContent = totalDiamonds;
}

// ⚡ Dash Variables
let isDashing = false;
let dashCooldown = false;
const dashSpeed = 35.0;
const dashDuration = 0.15;
let dashTimer = 0;
let dashDirection = new THREE.Vector3();

let bhopBonus = 0;      
let bhopChain = 0;      
let lastLandTime = 0;   
let shiftReleaseTime = 0; 

let isAiming = false;
const normalFOV = 90;
const aimedFOV = 60;

// 🔭 VITA SCOPE — right-click hold par asli sniper jaisa scope.
// Sirf VITA (slot 1) ke liye; AR-9/Pistol/Knife par halka ADS (FOV 60) hi rehta hai.
let isScoped = false;
const scopeFOV = 22; // 🔭 Scope zoom (90 → 22, ~4x).
// Scope overlay banao (ek hi baar) — gol khidki + crosshair + mil-dots.
function ensureScopeOverlay() {
    if (typeof document === 'undefined') return null;
    let el = document.getElementById('sniper-scope');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'sniper-scope';
    el.style.cssText = 'position:fixed;inset:0;z-index:200;pointer-events:none;display:none;';
    // Mil-dots: crosshair par chhote dots (asli sniper scope jaisa).
    let dots = '';
    [-24, -16, -8, 8, 16, 24].forEach((o) => {
        dots += '<div style="position:absolute;left:calc(50% + ' + o + 'vmin);top:50%;width:5px;height:5px;transform:translate(-50%,-50%);border-radius:50%;background:#000;"></div>';
        dots += '<div style="position:absolute;left:50%;top:calc(50% + ' + o + 'vmin);width:5px;height:5px;transform:translate(-50%,-50%);border-radius:50%;background:#000;"></div>';
    });
    el.innerHTML =
        // Kaala background, beech me gol khidki (scope se dekho).
        '<div style="position:absolute;inset:0;background:radial-gradient(circle at 50% 50%, transparent 0, transparent 33.5vmin, rgba(0,0,0,0.98) 34.5vmin, #000 100%);"></div>' +
        // Scope ki gol ring.
        '<div style="position:absolute;left:50%;top:50%;width:68vmin;height:68vmin;transform:translate(-50%,-50%);border-radius:50%;border:3px solid rgba(15,15,15,0.95);box-shadow:0 0 0 2px rgba(255,255,255,0.07), inset 0 0 40px rgba(0,0,0,0.55);"></div>' +
        // Crosshair: horizontal + vertical lines.
        '<div style="position:absolute;left:50%;top:50%;width:68vmin;height:2px;transform:translate(-50%,-50%);background:#000;"></div>' +
        '<div style="position:absolute;left:50%;top:50%;width:2px;height:68vmin;transform:translate(-50%,-50%);background:#000;"></div>' +
        dots +
        // Beech ka dot.
        '<div style="position:absolute;left:50%;top:50%;width:6px;height:6px;transform:translate(-50%,-50%);border-radius:50%;background:#000;"></div>';
    document.body.appendChild(el);
    return el;
}
// 🔭 Scope on/off — overlay + FOV zoom + gun/crosshair chhupao.
function setScope(on) {
    if (on) {
        if (isScoped) return;
        isScoped = true;
        const el = ensureScopeOverlay();
        if (el) el.style.display = 'block';
        try { camera.fov = scopeFOV; camera.updateProjectionMatrix(); } catch (e) {}
        // Scope se dekhte waqt gun nahi dikhti (asli sniper jaisa).
        try { if (gun) gun.visible = false; if (pistol) pistol.visible = false; if (knife) knife.visible = false; } catch (e) {}
        try { const ch = document.getElementById('crosshair'); if (ch) ch.style.display = 'none'; } catch (e) {}
    } else {
        if (!isScoped) return;
        isScoped = false;
        try { const el = document.getElementById('sniper-scope'); if (el) el.style.display = 'none'; } catch (e) {}
        try { camera.fov = normalFOV; camera.updateProjectionMatrix(); } catch (e) {}
        // Gun wapas — pushups me gun nahi dikhti (wahi rule).
        try {
            if (gun) gun.visible = (currentWeapon === 1) && !isDoingPushups;
            if (pistol) pistol.visible = (currentWeapon === 2) && !isDoingPushups;
            if (knife) knife.visible = (currentWeapon === 3) && !isDoingPushups;
        } catch (e) {}
        try { const ch = document.getElementById('crosshair'); if (ch) ch.style.display = ''; } catch (e) {}
    }
}

let headBobTimer = 0;
const bobFrequency = 10; // Gun bob ki speed (steps/sec jaisi).
const bobAmplitude = 0.05; // Gun bob ki height (0.05 = halki si harkat).
let playerWalkTimer = 0;
// 🔫 Viewmodel bob — chalte waqt gun upar/neeche + halki side sway.
// Sirf apni screen par (first-person viewmodel = camera ki child);
// dusre players ki gun nahi hilti (wo inGameGunGroups me hain).
let viewBobPhase = 0; // Chalte waqt aage badhta hai.
let viewBobAmount = 0; // 0 = khara (no bob), 1 = pura bob (smooth lerp).
// 📷 CAMERA BOB — chalte waqt gun ke saath SCREEN bhi hile (head bob).
// Sirf apni screen par (camera rotation + render-time Y offset);
// dusre players ko hamari screen ka bob nahi dikhta.
let camBobAmount = 0; // 0 = khara, 1 = pura bob (smooth lerp).
let landShake = 0; // 📷 Landing shake (0..1) — jump ke baad land par camera halka shake.
let landShakePhase = 0; // 📷 Landing shake ki oscillation phase.

let targets = [];
let bloodParticles = [];
let gun, muzzleFlash;
let firstPersonAR9 = null; // First-person rifle ki AR-9 (size lobbyGunScale se lagti hai)
let pistol, pistolMuzzleFlash;
let knife;
let currentWeapon = 1; // 1 = Rifle (default), 2 = Pistol, 3 = Knife
let knifeSwing = 0; // 0 = no swing, 1 = swinging (decays in animate)
// 🎒 INVENTORY GUNS — slot 1: 'ar9' ya 'vita' (sniper); slot 2:
// 'pistol' ya 'revolver'. VITA equip karo to AR-9 ki jagah VITA aati
// hai (slot 1). Per-account save (skinAccountId wali key), jaise skins.
let equippedGun1 = 'ar9';
let equippedGun2 = 'pistol';
let firstPersonVita = null; // First-person VITA (gun group ki child).
let firstPersonRevolver = null; // First-person revolver (pistol group ki child).
let firstPersonPistolParts = null; // Pistol ke parts (sub-group, revolver switch ke liye).
function gun1Key() { return (typeof skinAccountId !== 'undefined' && skinAccountId) ? ('pointerx_gun1_' + skinAccountId) : 'pointerx_gun1_v1'; }
function gun2Key() { return (typeof skinAccountId !== 'undefined' && skinAccountId) ? ('pointerx_gun2_' + skinAccountId) : 'pointerx_gun2_v1'; }
function loadEquippedGuns() {
    try {
        const g1 = localStorage.getItem(gun1Key());
        if (g1 === 'vita' || g1 === 'ar9') equippedGun1 = g1;
        const g2 = localStorage.getItem(gun2Key());
        if (g2 === 'revolver' || g2 === 'pistol') equippedGun2 = g2;
    } catch (e) {}
}
// 🎒 Equipped guns apply karo — first-person viewmodel me sahi gun dikhao
// (AR-9 ya VITA slot 1, pistol ya revolver slot 2) + muzzle flash ki
// position us gun ke muzzle par. Dusre players ki gun alag se sync hoti
// hai (server gun1). Weapon bar bhi yahan update hota hai.
function applyEquippedGuns() {
    if (firstPersonAR9) firstPersonAR9.visible = (equippedGun1 === 'ar9');
    if (firstPersonVita) firstPersonVita.visible = (equippedGun1 === 'vita');
    if (muzzleFlash) muzzleFlash.position.set(0.25, -0.22, equippedGun1 === 'vita' ? -1.18 : -1.05);
    if (firstPersonPistolParts) firstPersonPistolParts.visible = (equippedGun2 === 'pistol');
    if (firstPersonRevolver) firstPersonRevolver.visible = (equippedGun2 === 'revolver');
    if (pistolMuzzleFlash) pistolMuzzleFlash.position.set(0.22, -0.2, equippedGun2 === 'revolver' ? -0.78 : -0.72);
    // 🎒 Lobby gun bhi badlo (inventory lobby me hai — equip karte hi
    // character ki gun bhi VITA/AR-9 ho jaye).
    if (typeof lobbyGunGroup !== 'undefined' && lobbyGunGroup) {
        try {
            while (lobbyGunGroup.children.length) lobbyGunGroup.remove(lobbyGunGroup.children[0]);
            lobbyGunGroup.add(equippedGun1 === 'vita' ? buildVitaSniper() : buildAR9Gun());
        } catch (e) {}
    }
    // 🎨 Equipped gun skins dobara lagao (lobby gun abhi rebuild hui hai).
    try { if (typeof applyEquippedGunSkins === 'function') applyEquippedGunSkins(); } catch (e) {}
    try { if (typeof updateWeaponBar === 'function') updateWeaponBar(); } catch (e) {}
}
// 🗺️ PLAY SETTINGS — MAPS + SERVERS (regions).
// Ms-Parkoi default map hai (Jimmy ka parkour world). MAPS me aur maps
// add karo to selection logic (trending/random/single) khud kaam karegi.
// Map pick rule (Jimmy): 0 select = trending (sab se zyada log), 1 select =
// wahi map, saare select = random, kuch select = un me se random.
// Region: EU/Asia/NA/SA/Oceania/Middle East/Africa — per-account save.
// (Server abhi ek hi hai — region preference hai; alag region servers
// deploy karne par region ke hisab se connect hoga.)
const MAPS = [
    { id: 'worldx', name: 'WorldX', desc: 'Arena map', section: 'solo' },
    // 🗺️ Jimmy ka pehla map — hamesha rahega, naya map aane par purana
    // nahi hatega, har map PLAY SETTINGS me alag add hoga.
    { id: 'my_map_1', name: 'My Map (first)', desc: 'Jimmy\'s first map — 99 blocks', code: 'PXM1|My Map|0g00g00g00h00g00i00g00j00g00k00g00l00g00m00g00n00g00o00h00g00h00h00h00i00h00j00h00k00h00l00h00m00h00n00h00o00i00g00i00h00i00i00i00j00i00l00i00m00i00n00i00o00j00g00j00h00j00i00j00j00j00k00j00l00j00m00j00n00j00o00k00g00k00h00k00i00k00j00k00k00k00l00k00m00k00n00k00o00l00g00l00h00l00i00l00l00l00m00l00n00l00o00m00g00m00h00m00i00m00j00m00k00m00l00m00m00m00n00m00o00n00g00n00h00n00i00n00j00n00k00n00l00n00m00n00n00n00o00o00g00o00h00o00i00o00j00o00k00o00l00o00m00o00n00o00o00i00k00p00o00p00n00p00l00p00m00p00i00p00j00p00k00p00g00p00h00l00j00l00k00o10j00o10k00o10l00o20k00o30k00l00f00k00f00j00f00i00f0' },
    // 🎯 Xerese — Jimmy ka naya map (2026-12-16), SOLO section me.
    { id: 'xerese', name: 'Xerese', desc: 'Jimmy\'s map — 502 blocks', section: 'solo', code: 'PXM2|Xerese|7po007po07po007pp07po007pq07po007pr07po007ps07po007pt07po007pu07po007pv07po007pw07pp007po07pp007pp07pp007pq07pp007pr07pp007ps07pp007pt07pp007pu07pp007pv07pp007pw07pq007po07pq007pp07pq007pq07pq007pr07pq007pt07pq007pu07pq007pv07pq007pw07pr007po07pr007pp07pr007pq07pr007pr07pr007ps07pr007pt07pr007pu07pr007pv07pr007pw07ps007po07ps007pp07ps007pq07ps007pr07ps007ps07ps007pt07ps007pu07ps007pv07ps007pw07pt007po07pt007pp07pt007pq07pt007pt07pt007pu07pt007pv07pt007pw07pu007po07pu007pp07pu007pq07pu007pr07pu007ps07pu007pt07pu007pu07pu007pv07pu007pw07pv007po07pv007pp07pv007pq07pv007pr07pv007ps07pv007pt07pv007pu07pv007pv07pv007pw07pw007po07pw007pp07pw007pq07pw007pr07pw007ps07pw007pt07pw007pu07pw007pv07pw007pw07pq007ps07px007pw07px007pv07px007pt07px007pu07px007pq07px007pr07px007ps07px007po07px007pp07pt007pr07pt007ps07pt007pn07ps007pn07pr007pn07pq007pn07pp007pn07po007pn07pu007pn07pw007pn07pv007pn07px007pn07pn007pq37pn007pt37pn007ps37pn007pr37pm007pq37pm007pr37pm007ps37pm007pt37pl007pt37pl007ps37pl007pq37pl007pr37pk007pq37pk007pr37pk007ps37pk007pt37pj007pt37pj007ps37pj007pr37pj007pq37pi007pq37pi007pr37pi007ps37pi007pt37ph007pt37ph007ps37ph007pr37ph007pq37pg007pr37pg007pq37pg007ps37pg007pt37pf007pt37pf007ps37pf007pr37pf007pq37pe007pq37pe007ps37pe007pr37pe007pt37pd007pt37pc007pt37pd007ps37pc007ps37pd007pr37pc007pr37pd007pq37pc007pq37pc007pp37pc007po37pc007pu37pc007pv37pe007pu37pd007pu37pd007pv37pe007pv37pd007pp37pe007pp37pd007po37pe007po37pb007po37pb007pv37pb007pu37pa007po37pa007pp37pa007pv37pa007pu37p9007po37p8007po37p9007pq37p9007pp37p8007pp37p9007pr37p8007pr37p8007pq37p9007ps37p8007ps37p9007pu37p8007pu37p9007pt37p8007pt37p9007pv37p8007pv37pi007pu17pj007pu17pm007pu17pk007pu17pl007pu17pn007pu17pn007pv17pl007pv17pm007pv17pi007pv17pj007pv17pk007pv17pj007pw17pk007pw17pl007pw17pm007pw17pn007pw17pi007pw17pf007pv17pf007pu17pg007pu17pg007pv17ph007pu17ph007pv17pf007po17pf007pp17pg007po17pg007pp17ph007pp17ph007po17pi007pp17pj007pp17pk007pp17pl007pp17pm007pp17pi007po17pj007po17pk007po17pl007po17pn007pp17pm007po17pn007po17pm007pn17pn007pn17pj007pn17pk007pn17pl007pn17px017pw47pw017pw47pu017pw47pv017pw47pt017pw47pr017pw47ps017pw47po017pw47pp017pw47pq017pw47px017pv47px017pu47px017ps47px017pt47px017pr47px017pq47px017po47px017pp47px017pn47pw017pn47pv017pn47pu017pn47pt017pn47pr017pn47ps017pn47pq017pn47pp017pn47pn017pn47pm017pn47pl017pn47pk017pn47pj017pn47pn017pw47pm017pw47pk017pw47pj017pw47pl017pw47pi017pw47pj017po47pi017po47ph017po47pg017po47pi017pv47ph017pv47pg017pv47pf017pv47pf017po47pe017po47pd017po47pd017pv47pc017pv47pe017pv47pc017po47pb017po47pa017po47p9017po47p8017po47p8017pp47p8017pq47p8017ps47p8017pr47p8017pt47p8017pv47p8017pu47pb017pv47pa017pv47p9017pv47pa007pq67pa007pr67pa007ps67pa007pt67pb007pt67pb007ps67pb007pr67pb007pq67pb007pp37pi017pu77pi017pt77pi017ps77pi017pr77pi017pp77pi027pp77pi037pp77pi037pq77pi037pr77pi027pr77pi037ps77pi037pt77pi037pu77pi027pu77pi027pv77ph027pv77pg027pv77pf027pv77pc027pv77pb027pv77pa027pv77p8027pv77p9027pv77pi037pv77ph037pv77pg037pv77pb037pv77pa037pv77p9037pv77p8037pv77p8027pu77p8037pu77p8027pt77p8037pt77p8027ps77p8037ps77p8027pr77p8027pq77p8037pr77p8037pq77p8027pp77p8037pp77p8037po77p9037po77p8027po77p9027po77pa027po77pb027po77pa037po77pb037po77pc027po77pc037po77pd027po77pd037po77pe027po77pe037po77pf027po77pf037po77pg027po77pg037po77pi027po77ph027po77pi037po77ph037po77pe027pv87pd027pv87pc037pv87pd037pv87pe037pv87pf037pv87pi027pt87pi027ps87ps017pt57ps027pt57ps037pt57ps047pt57ps057pt57pr057pt97pr047pt97ps057ps97ps047ps97pt047pt97ps047pu97ps037ps97pt037pt97pt037ps97pt037pu97ps037pu97pr037pt97pr037ps97pr037pu97ps037pr97pq037pt97ps037pv97pu037pt97ps067pt97ps057pu97pt057pt97pr027pt57pi047pv77pi047pu77pi047pt77pi047pr77pi047pq77pi047pp77pi047po77ph047pv77pg047pv77pf047pv77pe047pv77pd047pv77pc047pv77pb047pv77p8047pv77p9047pv77pa047pv77p8047pu77p8047pt77p8047ps77p8047pr77p8047pq77p8047po77p8047pp77p9047po77pa047po77pc047po77pb047po77pg047po77pf047po77pe047po77pd047po77ph047po77ph047pu27pg047pu27pg047pt27pf047pu27pe047pu27pd047pu27pc047pu27pa047pu27pb047pu27p9047pu27p9047pt27p9047ps27p9047pr27p9047pq27p9047pp27pa047pp27pb047pp27pc047pp27pd047pp27pe047pp27pf047pp27pg047pp27ph047pp27ph047pq27ph047pr27ph047ps27ph047pt27pf047pt27pf047ps27pg047ps27pg047pr27pg047pq27pf047pq27pe047pq27pd047pq27pc047pq27pb047pq27pa047pq27pa047pr27pb047pr27pa047ps27pb047ps27pa047pt27pb047pt27pc047pt27pd047pt27pd047ps27pc047ps27pc047pr27pd047pr27pe047pr27pe047pt27pe047ps27pf047pr27pi047ps77pa017psi7pa017pri7pb017psi7pb017pri7p9017ps37p9017pr37p9017pq47p9017pt47p9027pqq' },
    // 🗺️ Jimmy ka map — alag Map Editor website se EXPORT code bheja
    // (2026-12-15), yehi game ka DEFAULT map hai.
    { id: 'my_map', name: 'My Map', desc: 'Jimmy\'s map — default', code: 'PXM2|My Map|7po007po07po007pp07po007pq07po007pr07po007ps07po007pt07po007pu07po007pv07po007pw07pp007po07pp007pp07pp007pq07pp007pr07pp007ps07pp007pt07pp007pu07pp007pv07pp007pw07pq007po07pq007pp07pq007pq07pq007pr07pq007pt07pq007pu07pq007pv07pq007pw07pr007po07pr007pp07pr007pq07pr007pr07pr007ps07pr007pt07pr007pu07pr007pv07pr007pw07ps007po07ps007pp07ps007pq07ps007pr07ps007ps07ps007pt07ps007pu07ps007pv07ps007pw07pt007po07pt007pp07pt007pq07pt007pt07pt007pu07pt007pv07pt007pw07pu007po07pu007pp07pu007pq07pu007pr07pu007ps07pu007pt07pu007pu07pu007pv07pu007pw07pv007po07pv007pp07pv007pq07pv007pr07pv007ps07pv007pt07pv007pu07pv007pv07pv007pw07pw007po07pw007pp07pw007pq07pw007pr07pw007ps07pw007pt07pw007pu07pw007pv07pw007pw07pq007ps07px007pw07px007pv07px007pt07px007pu07px007pq07px007pr07px007ps07px007po07px007pp07pt007pr07pt007ps07pt007pn07ps007pn07pr007pn07pq007pn07pp007pn07po007pn07pu007pn07pw007pn07pv007pn07px007pn07pn007pq37pn007pt37pn007ps37pn007pr37pm007pq37pm007pr37pm007ps37pm007pt37pl007pt37pl007ps37pl007pq37pl007pr37pk007pq37pk007pr37pk007ps37pk007pt37pj007pt37pj007ps37pj007pr37pj007pq37pi007pq37pi007pr37pi007ps37pi007pt37ph007pt37ph007ps37ph007pr37ph007pq37pg007pr37pg007pq37pg007ps37pg007pt37pf007pt37pf007ps37pf007pr37pf007pq37pe007pq37pe007ps37pe007pr37pe007pt37pd007pt37pc007pt37pd007ps37pc007ps37pd007pr37pc007pr37pd007pq37pc007pq37pc007pp37pc007po37pc007pu37pc007pv37pe007pu37pd007pu37pd007pv37pe007pv37pd007pp37pe007pp37pd007po37pe007po37pb007po37pb007pv37pb007pu37pa007po37pa007pp37pa007pv37pa007pu37p9007po37p8007po37p9007pq37p9007pp37p8007pp37p9007pr37p8007pr37p8007pq37p9007ps37p8007ps37p9007pu37p8007pu37p9007pt37p8007pt37p9007pv37p8007pv37pi007pu17pj007pu17pm007pu17pk007pu17pl007pu17pn007pu17pn007pv17pl007pv17pm007pv17pi007pv17pj007pv17pk007pv17pj007pw17pk007pw17pl007pw17pm007pw17pn007pw17pi007pw17pf007pv17pf007pu17pg007pu17pg007pv17ph007pu17ph007pv17pf007po17pf007pp17pg007po17pg007pp17ph007pp17ph007po17pi007pp17pj007pp17pk007pp17pl007pp17pm007pp17pi007po17pj007po17pk007po17pl007po17pn007pp17pm007po17pn007po17pm007pn17pn007pn17pj007pn17pk007pn17pl007pn17px017pw47pw017pw47pu017pw47pv017pw47pt017pw47pr017pw47ps017pw47po017pw47pp017pw47pq017pw47px017pv47px017pu47px017ps47px017pt47px017pr47px017pq47px017po47px017pp47px017pn47pw017pn47pv017pn47pu017pn47pt017pn47pr017pn47ps017pn47pq017pn47pp017pn47po017pn47pn017pn47pm017pn47pl017pn47pk017pn47pj017pn47pn017pw47pm017pw47pk017pw47pj017pw47pl017pw47pi017pw47pj017po47pi017po47ph017po47pg017po47pi017pv47ph017pv47pg017pv47pf017pv47pf017po47pe017po47pd017po47pd017pv47pc017pv47pe017pv47pc017po47pb017po47pa017po47p9017po47p8017po47p8017pp47p8017pq47p8017ps47p8017pr47p8017pt47p8017pv47p8017pu47pb017pv47pa017pv47p9017pv47pa007pq67pa007pr67pa007ps67pa007pt67pb007pt67pb007ps67pb007pr67pb007pq67pb007pp37pa027pv77pb027pv77pc027pv77pd027pv77pc037pv77pb037pv77p9027pv77p9037pv77pe027pv77pe037pv77pc047pv77pd047pv77pb047pv77pa047pv77pb057pv77pb067pv77p8027po97p9027po97pa027po97pb027po97ph017ptn7ph017psn7ph017prn' },
    // 🗺️ Jimmy ka naya map (2026-12-17) — 162 blocks, code file se aaya.
    // Purane maps (My Map pehla, My Map, Xerese, WorldX) sab rahenge.
    { id: 'my_map_2', name: 'NOONE', desc: 'Jimmy\'s parkour map — 205 blocks, knife only, zero damage', section: 'parkour', code: 'PXM2|NOONE|7pr007pp07pr007pq07pr007pr07pr007ps07pr007pt07pr007pu07ps007pp07ps007pq07ps007pr07ps007ps07ps007pt07ps007pu07ps007pv07pt007pp07pt007pq07pt007pr07pt007ps07pt007pt07pt007pu07pt007pv07pu007pp07pu007pq07pu007pr07pu007ps07pu007pt07pu007pu07pu007pv07pv007pp07pv007pq07pv007pr07pv007ps07pv007pt07pv007pu07pv007pv07pw007pp07pw007pq07pw007pr07pw007ps07pw007pt07pw007pu07pw007pv07pr007pv07pk007pt07pk007ps07pk007pp07pk007pr07pk007pq07pk007pv07pk007pu07pj007pp07pj007pr07pj007pq07pj007ps07pj007pt07pj007pv07pj007pu07pi007pp07pi007pq07pi007pr07pi007ps07pi007pt07pi007pu07pi007pv07ph007pv07ph007pp07ph007pr07ph007pq07ph007ps07ph007pt07ph007pu07pg007pv07pf007pv07pe007pv07pg007pu07pf007pu07pe007pu07pg007pt07pf007pt07pe007pt07pg007pr07pf007pr07pe007pr07pg007ps07pf007ps07pe007ps07pg007pq07pf007pq07pe007pq07pg007pp07pf007pp07pe007pp07pn007pr37pp007pt37pk017pp77pj027pq77pi037pr77ph047ps77pg057pt77pf067pu77pd067pw77pc067pu77pc067pv77pc067pw77pe067px77pd067px77pc067px77pf067px77pd067py77pb067pw77pb067py77pa067pz77p9067q077p8067q177p8067q207p8067q307p7067q207p8067q407p7067q307p7067q407p8067q807p6067qe07p8067qd07p6067qi07pw017pq47pw017pr47pw017ps47pw017pt47pw027pu47pw027pt47pw027ps47pw027pr47pw027pq47pw037pq47pw037pr47pw037pt47pw037pu47pw047pu47pw047pt47pw047pr47pw047pq47pw037ps47pw047ps47pw017pu47p6067qfn7p6067qgn7p6067qhn7p8067qen7p7067qen7p7067ql67p6067qln7p7067qpn7p6067qp67p7067qsn7p5067qsn7p4067qsn7p8067qs67p6067qsn7p4067qv67p5067qvn7p7067qvn7p8067qvn7p6067qv67p4077qvp7p8077q8q7p6077qpq7pl007ppn7pm007ppn7pn007ppn7po007ppn7pp007ppn7pl007pvn7pm007pvn7pn007pvn7po007pvn7pp007pvn7pq007pvn7pl007pun7pm007pun7pn007pun7po007pun7pp007pun7pq007pun7pl007ptn7pm007ptn7pn007ptn7po007ptn7pq007ptn7pl007psn7pm007psn7pn007psn7po007psn7pp007psn7pq007psn7pl007prn7pm007prn7pl007pqn7pm007pqn7pn007pqn7po007pqn7po007prn7pp007prn7pp007pqn7pq007prn7pq007ppn7pq007pqn' },
];
const REGIONS = [
    { id: 'eu', name: 'EU', desc: 'Europe' },
    { id: 'asia', name: 'Asia', desc: 'Asia' },
    { id: 'na', name: 'NA', desc: 'North America' },
    { id: 'sa', name: 'SA', desc: 'South America' },
    { id: 'oce', name: 'Oceania', desc: 'Oceania' },
    { id: 'me', name: 'Middle East', desc: 'Middle East' },
    { id: 'af', name: 'Africa', desc: 'Africa' }
];
const DEFAULT_MAP_ID = 'my_map'; // Jimmy ka map default hai (Map Editor se code bheja). // MAP EDITOR hata diya — sirf WorldX. // 🗺️ Ms-Parkoi default world (Jimmy, 2026-12-12).
const DEFAULT_REGION_ID = 'eu';
let currentMap = DEFAULT_MAP_ID; // Is game ka picked map (PLAY par pickMap se).
let mapPlayerCounts = {}; // map id -> players (server se aaye to trending ke liye).
function playSettingsMapsKey() { return (typeof skinAccountId !== 'undefined' && skinAccountId) ? ('pointerx_play_maps_v2_' + skinAccountId) : 'pointerx_play_maps_v2'; }
function playSettingsRegionKey() { return (typeof skinAccountId !== 'undefined' && skinAccountId) ? ('pointerx_play_region_' + skinAccountId) : 'pointerx_play_region_v1'; }
function getSelectedMaps() {
    try {
        const raw = localStorage.getItem(playSettingsMapsKey());
        // Pehli dafa (koi save nahi): sirf Ms-Parkoi (default map).
        if (raw === null || raw === undefined) return [DEFAULT_MAP_ID];
        const arr = JSON.parse(raw);
        if (!Array.isArray(arr)) return [DEFAULT_MAP_ID];
        // Khaali array bhi valid hai (0 select = trending) — use wapas do.
        return arr.filter((id) => getAllMaps().some((m) => m.id === id));
    } catch (e) { return [DEFAULT_MAP_ID]; }
}
function setSelectedMaps(ids) {
    try {
        const valid = (Array.isArray(ids) ? ids : []).filter((id) => getAllMaps().some((m) => m.id === id));
        localStorage.setItem(playSettingsMapsKey(), JSON.stringify(valid));
    } catch (e) {}
}
function getSelectedRegion() {
    try {
        const r = localStorage.getItem(playSettingsRegionKey());
        if (r && REGIONS.some((x) => x.id === r)) return r;
    } catch (e) {}
    return DEFAULT_REGION_ID;
}
function setSelectedRegion(id) {
    try { if (REGIONS.some((x) => x.id === id)) localStorage.setItem(playSettingsRegionKey(), id); } catch (e) {}
}
// Trending map — sab se zyada players wala; count na ho to default (Ms-Parkoi).
function getTrendingMap() {
    // Count na ho to DEFAULT (Ms-Parkoi) — bestCount 0 se shuru taake
    // 0-count wala pehla map default ko override na kare.
    let best = DEFAULT_MAP_ID, bestCount = 0;
    getAllMaps().forEach((m) => {
        const c = (mapPlayerCounts && typeof mapPlayerCounts[m.id] === 'number') ? mapPlayerCounts[m.id] : 0;
        if (c > bestCount) { bestCount = c; best = m.id; }
    });
    return best;
}
// Map pick (PLAY par): 0 select = trending, 1 = wahi, saare = random,
// kuch = un me se random.
function pickMap() {
    const sel = getSelectedMaps();
    if (sel.length === 0) return getTrendingMap();
    if (sel.length === 1) return sel[0];
    const all = getAllMaps();
    if (sel.length >= all.length) return all[Math.floor(Math.random() * all.length)].id;
    return sel[Math.floor(Math.random() * sel.length)];
}
function mapName(id) { const m = getAllMaps().find((x) => x.id === id); return m ? m.name : id; }
function regionName(id) { const r = REGIONS.find((x) => x.id === id); return r ? r.name : id; }
// 🔫 AR-9 FULL-AUTO — left click dabaye rakho to AR-9 (rifle) lagatar
// chalti hai (shotgun ki tarha ek-ek click nahi). Sirf rifle (weapon 1)
// auto hai; pistol semi-auto (ek click = ek goli), knife ek swing/click.
let isMouseHeld = false; // Left mouse button daba hua hai.
let lastAutoShotTime = 0; // Aakhri auto goli ka time (ms).
const AR9_FIRE_INTERVAL_MS = 100; // AR-9 fire rate (100ms = 600 RPM).
const KNIFE_BASE_ROT = { x: 0.12, z: -0.45 }; // Knife ki diagonal hold pose
let chatHideTimer = null;
let weaponBarBuilt = false;
let weaponBarStylesInjected = false;
let isShooting = false;
let recoilTimer = 0;
let localPlayerParts = null;

// 🌇 Day/night (Minecraft-style game cycle — NOT real 24h). Sun aur moon
// aasman me ghoomte hain; roshni/shadow ka mood badalta hai.
const DAY_NIGHT_CYCLE = 600; // poora din-raat = 10 min (600 sec)
let gameTime = 0; // cycle me guzra waqt (sec)
let gameSun = null, gameSunGlow = null;
let gameMoon = null, gameMoonGlow = null;
let gameGrassTufts = []; // 🌿 Minecraft jaisi tall grass (crossed planes), hawa se hilti hai.
let treeCanopies = []; // 🌳 Real trees ki canopies (patte) — hawa se hilne ke liye.
let gameStars = null;
let gameSkyCanvas = null, gameSkyCtx = null, gameSkyTexture = null;
let gameAmbientLight = null, gameDirLight = null;
let dayNightSkyTimer = 0; // sky redraw throttle (har frame nahi)
const _skyC1 = new THREE.Color(), _skyC2 = new THREE.Color(); // colour lerp temps
let localShadowBody = null; // Apne player ka shadow-only body (layer 1)
// Sky palettes — 6 gradient stops each (top → horizon → bottom).
const SKY_STOPS = [0, 0.35, 0.55, 0.63, 0.72, 1];
const SKY_PALETTES = {
    night: ['#050914', '#0a1830', '#12233d', '#1a2f4a', '#0d1526', '#05070f'],
    sunset: ['#16224d', '#2e4a7a', '#7a8fc0', '#ffab6e', '#e87a4a', '#3a2a4a'],
    // Din — smooth neela gradient (upar gehra, horizon par halka). Koi
    // near-white stop nahi — pehle '#cfe8ff' (0.72) se aasman me ek safed
    // line/band banta tha jo aankhon ke samne aata tha jab sky ki taraf dekho.
    day: ['#2f6fd0', '#4a90d9', '#6fa8dd', '#8fc0e8', '#a8d0f0', '#b8d8f0']
};

// Multiplayer Setup
const socket = (typeof io !== 'undefined') ? io() : { on: () => {}, emit: () => {}, id: 'local' };
const otherPlayers = {};
let lobbyCharacter = null;
let lobbySteveParts = null;
let lobbyScene = null;
let lobbyCamera = null;
let lobbyPlatform = null;

let lobbyPlayerSize = 0.65;
let lobbyPlayerRotate = 0;
let lobbyShadowScale = 0.5;

// Official Minecraft dimensions (screenshot): height 1.8m, hitbox 1.8 x 0.6m,
// eye level 1.62m. Character mesh is 2.0 tall and body 0.6 wide, so Y scale
// 0.9 (1.8/2.0) — width (0.6) and eye level (1.62) stay as-is.
const PLAYER_HEIGHT_RATIO = 0.9;
function setPlayerScale(obj, size) {
    obj.scale.set(size, size * PLAYER_HEIGHT_RATIO, size);
}

// Lobby gun editor state: x = left(-)/right(+), y = gun centre height,
// scale = gun size. Base pose ab Jimmy ki look hai (x -0.05, y 1.15,
// scale 1.30); z 0.62 hi hai taake gun haathon se aage rahe.
// Size lobby + game dono me lagti hai (lobbyGunScale shared hai);
// X position SIRF lobby ki hai — game ki gun ki X alag hai (inGameGunPosX).
let lobbyGunGroup = null;
let lobbyGunX = -0.05;
let lobbyGunY = 1.15;
let lobbyGunZ = 0.62;
let lobbyGunScale = 1.30;

// Crouch pose (bethne ki position): Jimmy khud banata hai — lobby me
// CROUCH POSE sliders + SIT PREVIEW se. Yehi values game me Shift wale
// crouch ki pose hain (hips aage, knees bend, body drop). Default ab
// Jimmy ki set ki hui pose hai (0.6 / 1.6 / 0.23).
let crouchHip = 0.6;
let crouchKnee = 1.6;
let crouchDrop = 0.23;
let lobbyCrouchPreview = false;

// In-game gun editor state (doosre players ki gun, lobby/first-person gun nahi).
// rot degrees me hai, pos character-local units me. Base ab Jimmy ki look
// hai: posX -0.1, posY 1.65, posZ 0.4, rotX 5. PosX character ke
// left/right hai, posZ aage/peeche hai jo side view me screen par
// left/right lagta hai.
let inGameGunGroups = [];
let inGameGunRotX = 5;
let inGameGunRotY = 5;
let inGameGunPosX = -0.25;
let inGameGunPosY = 1.65;
let inGameGunPosZ = 0.25;
let inGamePlayerSize = 1;
let inGamePlayerRotate = 0;
// 💪 Pushup body height (zameen se upar) — in-game editor (G) se set hoti
// hai, default 0.45. Kam ho to banda zameen me ghus jata hai (is liye 0.45).
let inGamePushupHeight = 0.45;
let isInGameGunEditing = false;

// 🌟 Full Advanced Custom Parts & Elbow State
const partNames = ['head', 'body', 'leftArm', 'rightArm', 'leftLeg', 'rightLeg', 'leftElbow', 'rightElbow', 'leftKnee', 'rightKnee'];
let lobbyCustomParts = {};

partNames.forEach(p => {
    lobbyCustomParts[p] = {
        scale: 1,
        rotX: 0, rotY: 0, rotZ: 0,
        posX: 0, posY: 0, posZ: 0
    };
});

// 👤 Jimmy ki look, ab app.js me default hai (uske localhost localStorage
// se li gayi values). Kisi bhi Google account / browser / device par yahi
// look dikhegi, localStorage khali ho to bhi. Neeche localStorage load
// iske upar chadhta hai, to jo baad me badlo ge wo phir bhi save hoga.
// (2026-11-09, image-54/55/56: Jimmy ne ADVANCED PARTS editor ki values
// bheji — head/body/arms/legs/elbows/knees, sab isi bake me hain.
// image-57/58: head rotZ -0.04 aur leftArm rotX -0.94 dobara bake kiye.)
const DEFAULT_LOOK_CUSTOM_PARTS = {
    head: { rotX: -0.14, rotY: 0.16, rotZ: -0.04, posY: -0.05 },
    body: { rotX: -0.04, rotY: 0.26, rotZ: 0.06, posY: -0.05 },
    leftArm: { scale: 0.90, rotX: -1.24, rotY: 0.36, rotZ: 0.16 },
    rightArm: { scale: 0.90, rotX: -0.94, rotY: -0.74, rotZ: -0.04 },
    leftLeg: { scale: 1.05, rotX: -0.04, rotY: -1.54, rotZ: 0.36 },
    rightLeg: { scale: 1.10, rotX: 0.46, rotY: -1.34, rotZ: 0.46, posY: 0.10 },
    leftElbow: { rotX: 0.06, rotY: -0.54 },
    rightElbow: { rotX: -0.24, rotY: -1.24 },
    leftKnee: { rotX: 0.06, rotY: -1.54 },
    rightKnee: { rotX: -0.04, rotY: -0.14 }
};
Object.keys(DEFAULT_LOOK_CUSTOM_PARTS).forEach((part) => {
    const baked = DEFAULT_LOOK_CUSTOM_PARTS[part];
    Object.keys(baked).forEach((prop) => { lobbyCustomParts[part][prop] = baked[prop]; });
});

try {
    if (typeof localStorage !== 'undefined') {
        const savedSize = parseFloat(localStorage.getItem('pointerx_lobby_player_size'));
        if (!isNaN(savedSize) && savedSize >= 0.3 && savedSize <= 1) lobbyPlayerSize = savedSize;
        const savedRot = parseFloat(localStorage.getItem('pointerx_lobby_player_rotate'));
        if (!isNaN(savedRot) && savedRot >= -180 && savedRot <= 180) lobbyPlayerRotate = savedRot;
        const savedShadow = parseFloat(localStorage.getItem('pointerx_lobby_shadow_scale'));
        if (!isNaN(savedShadow) && savedShadow >= 0.3 && savedShadow <= 2) lobbyShadowScale = savedShadow;
        const savedGunX = parseFloat(localStorage.getItem('pointerx_lobby_gun_x'));
        if (!isNaN(savedGunX)) lobbyGunX = Math.min(0.6, Math.max(-0.6, savedGunX));
        const savedGunY = parseFloat(localStorage.getItem('pointerx_lobby_gun_y'));
        if (!isNaN(savedGunY)) lobbyGunY = Math.min(1.35, Math.max(0.6, savedGunY));
        const savedLobbyGunZ = parseFloat(localStorage.getItem('pointerx_lobby_gun_z'));
        if (!isNaN(savedLobbyGunZ)) lobbyGunZ = Math.min(1, Math.max(0.3, savedLobbyGunZ));
        const savedGunScale = parseFloat(localStorage.getItem('pointerx_lobby_gun_scale'));
        if (!isNaN(savedGunScale)) lobbyGunScale = Math.min(2, Math.max(0.5, savedGunScale));
        // 👥 Side character (joined friend) ki size/turn — admin ki saved values.
        const savedSideSize = parseFloat(localStorage.getItem('pointerx_lobby_side_size'));
        if (!isNaN(savedSideSize) && savedSideSize >= 0.3 && savedSideSize <= 1) sideCharSize = savedSideSize;
        const savedSideTurn = parseFloat(localStorage.getItem('pointerx_lobby_side_turn'));
        if (!isNaN(savedSideTurn) && savedSideTurn >= -1.5 && savedSideTurn <= 1.5) sideCharTurn = savedSideTurn;
        const savedCrouchHip = parseFloat(localStorage.getItem('pointerx_crouch_hip'));
        if (!isNaN(savedCrouchHip)) crouchHip = Math.min(1.2, Math.max(0, savedCrouchHip));
        const savedCrouchKnee = parseFloat(localStorage.getItem('pointerx_crouch_knee'));
        if (!isNaN(savedCrouchKnee)) crouchKnee = Math.min(2, Math.max(0, savedCrouchKnee));
        const savedCrouchDrop = parseFloat(localStorage.getItem('pointerx_crouch_drop'));
        if (!isNaN(savedCrouchDrop)) crouchDrop = Math.min(0.3, Math.max(0, savedCrouchDrop));
        const savedCrouchPreview = localStorage.getItem('pointerx_crouch_preview');
        if (savedCrouchPreview === '1') lobbyCrouchPreview = true;
        const savedIGRotX = parseFloat(localStorage.getItem('pointerx_ingame_gun_rotX'));
        if (!isNaN(savedIGRotX)) inGameGunRotX = Math.min(60, Math.max(-60, savedIGRotX));
        const savedIGRotY = parseFloat(localStorage.getItem('pointerx_ingame_gun_rotY'));
        if (!isNaN(savedIGRotY)) inGameGunRotY = Math.min(60, Math.max(-60, savedIGRotY));
        const savedIGPosX = parseFloat(localStorage.getItem('pointerx_ingame_gun_posX'));
        if (!isNaN(savedIGPosX)) inGameGunPosX = Math.min(1, Math.max(-1, savedIGPosX));
        const savedIGPosY = parseFloat(localStorage.getItem('pointerx_ingame_gun_posY'));
        if (!isNaN(savedIGPosY)) inGameGunPosY = Math.min(2, Math.max(0.6, savedIGPosY));
        const savedIGPosZ = parseFloat(localStorage.getItem('pointerx_ingame_gun_posZ'));
        if (!isNaN(savedIGPosZ)) inGameGunPosZ = Math.min(1, Math.max(-0.5, savedIGPosZ));
        const savedIGPlayerSize = parseFloat(localStorage.getItem('pointerx_ingame_player_size'));
        if (!isNaN(savedIGPlayerSize)) inGamePlayerSize = Math.min(2, Math.max(0.3, savedIGPlayerSize));
        const savedIGPlayerRotate = parseFloat(localStorage.getItem('pointerx_ingame_player_rotate'));
        if (!isNaN(savedIGPlayerRotate)) inGamePlayerRotate = Math.min(180, Math.max(-180, savedIGPlayerRotate));
        // 💪 Pushup height (zameen se upar) — default 0.45 (zameen me na ghuse).
        const savedIGPushupHeight = parseFloat(localStorage.getItem('pointerx_ingame_pushup_height'));
        if (!isNaN(savedIGPushupHeight)) inGamePushupHeight = Math.min(0.8, Math.max(0.3, savedIGPushupHeight));
        
        partNames.forEach(part => {
            ['scale', 'rotX', 'rotY', 'rotZ', 'posX', 'posY', 'posZ'].forEach(prop => {
                const val = parseFloat(localStorage.getItem(`pointerx_custom_${part}_${prop}`));
                if (!isNaN(val)) lobbyCustomParts[part][prop] = val;
            });
        });
    }
} catch (e) {}

let lastLocalChatText = '';
let lastLocalChatTime = 0;
let lastServerChatKey = '';
let lastServerChatTime = 0;
const shownChatIds = new Set();

let isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
let mobileJoystick = { active: false, x: 0, y: 0 };
let touchLook = { active: false, startX: 0, startY: 0 };
// 📱 Mobile multi-touch — har ungli (touch) ka apna identifier hota hai,
// is liye joystick + look + buttons EK SAATH chalte hain (bari bari nahi).
let joystickTouchId = null; // Joystick wali ungli ka touch id.
let joystickCenter = { x: 0, y: 0 }; // Joystick circle ka centre (screen px).
let lookTouchId = null; // Look (dekhne) wali ungli ka touch id.
let lookLast = { x: 0, y: 0 }; // Look ki aakhri position (delta ke liye).
let mobileMoveX = 0; // Joystick analog: -1 (left) se 1 (right).
let mobileMoveZ = 0; // Joystick analog: -1 (peeche) se 1 (aage).
let mobileChatOpen = false; // Mobile chat khula hai ya nahi.
// 📱 Landscape lock — mobile par game sirf landscape (aada) me chalega.
// Portrait me PLAY dabao to game start nahi hota, rotate ka intezar hota hai.
let waitingForLandscape = false; // PLAY daba diya, landscape ka intezar hai.
let waitingPlayerName = ''; // Landscape hote hi is naam se game start hoga.

let authInitialized = false;

const sounds = {
    shoot: new Audio('sounds/shoot.mp3'),
    jump: new Audio('sounds/jump.mp3'),
    dash: new Audio('sounds/jump.mp3'),
    hit: new Audio('sounds/hit.mp3'),
    death: new Audio('sounds/death.mp3')
};

sounds.shoot.volume = 0.5;
sounds.jump.volume = 0.4;
sounds.dash.volume = 0.6;
sounds.hit.volume = 0.6;
sounds.death.volume = 0.7;

function playSound(soundName) {
    if (sounds[soundName]) {
        try {
            const soundClone = sounds[soundName].cloneNode();
            soundClone.volume = sounds[soundName].volume;
            const playPromise = soundClone.play();
            if (playPromise !== undefined) {
                playPromise.catch(error => {});
            }
        } catch (e) {}
    }
}

function unlockAudio() {
    Object.keys(sounds).forEach(key => {
        sounds[key].play().then(() => {
            sounds[key].pause();
            sounds[key].currentTime = 0;
        }).catch(() => {});
    });
    window.removeEventListener('click', unlockAudio);
    window.removeEventListener('touchstart', unlockAudio);
}
window.addEventListener('click', unlockAudio);
window.addEventListener('touchstart', unlockAudio);

// 🔫 AK-47 auto-fire sound — har goli ki awaz (shoot.mp3) alag clone
// me bajti hai; 100ms par goliyan overlap ho kar AK-47 jaisi lagatar
// awaz banti hain (ek loop me gap aa sakta tha). Clones track hote
// hain taake mouse chorte hi sab TURANT band ho jayein (warna aakhri
// goliyan bajti rehti). Sirf AR-9 (weapon 1) ye use karta hai.
let autoShotSounds = [];
function playAutoShotSound() {
    try {
        const s = sounds.shoot.cloneNode();
        s.volume = sounds.shoot.volume;
        autoShotSounds.push(s);
        s.onended = () => { const i = autoShotSounds.indexOf(s); if (i !== -1) autoShotSounds.splice(i, 1); };
        const p = s.play();
        if (p !== undefined) p.catch(() => {});
    } catch (e) {}
}
function stopAutoShotSounds() {
    try {
        autoShotSounds.forEach((s) => { try { s.pause(); s.currentTime = 0; } catch (e) {} });
        autoShotSounds = [];
    } catch (e) {}
}

init();
animate();

function setupAuthListener() {
    if (authInitialized) return;
    const auth = window.firebaseAuth;
    if (!auth || !window.onAuthStateChanged) return;

    authInitialized = true;

    if (window.getRedirectResult) {
        window.getRedirectResult(auth).then((result) => {
            if (result && result.user) {
                showGoogleNamePrompt(result.user);
            }
        }).catch((err) => {});
    }

    // Starting point hamesha lobby hai: URL khulte hi naam wala lobby
    // dikhega, PLAY dabane par hi game start hogi. Saved naam (Google ya
    // guest) lobby me pehle se bhara hua milega, lekin game khud start
    // nahi hogi — pehle aisa hota tha ke saved naam milte hi game seedha
    // shuru ho jati thi aur lobby dikhta hi nahi tha.
    window.onAuthStateChanged(auth, (user) => {
        if (user) {
            if (!gameStarted) {
                showGoogleNamePrompt(user);
            }
        } else {
            if (!gameStarted) {
                initNamePrompt();
            }
        }
    });
}

if (window.firebaseAuth) {
    setupAuthListener();
} else {
    window.addEventListener('firebase-ready', setupAuthListener);
    window.addEventListener('load', () => {
        setTimeout(() => {
            if (!authInitialized && !gameStarted) {
                initNamePrompt();
            }
        }, 1000);
    });
}

window.addEventListener('load', () => {
    setupExitButton();
    setupChatSystem();
});

function setupChatSystem() {
    const chatInput = document.getElementById('chat-input');
    const chatInputWrapper = document.getElementById('chat-input-wrapper');
    const sendBtn = document.getElementById('chat-send-btn');
    // Chat shuru me chhupa rahe — Enter/T dabane par hi khulega.
    const chatContainer = document.getElementById('chat-container');
    if (chatContainer) chatContainer.style.display = 'none';

    if (sendBtn) {
        sendBtn.addEventListener('click', () => {
            submitChatMessage();
        });
    }

    if (chatInput) {
        chatInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.code === 'Enter') {
                e.preventDefault();
                e.stopPropagation();
                submitChatMessage();
            }
        });
    }
}

function submitChatMessage() {
    const chatInput = document.getElementById('chat-input');
    const chatInputWrapper = document.getElementById('chat-input-wrapper');
    if (!chatInput) return;

    const text = chatInput.value.trim();
    if (text !== '') {
        const msgId = (socket.id || 'local') + '-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7);
        shownChatIds.add(msgId);
        appendChatMessage(playerName, text, 'white');
        lastLocalChatText = text;
        lastLocalChatTime = Date.now();
        socket.emit('sendChatMessage', { id: msgId, message: text });
    }
    chatInput.value = '';
    if (chatInputWrapper) chatInputWrapper.style.display = 'none';
    // Enter dabate hi fade shuru — 2 sec me halki ho kar gayab.
    const chatContainer = document.getElementById('chat-container');
    if (chatContainer) {
        if (chatHideTimer) { clearTimeout(chatHideTimer); chatHideTimer = null; }
        chatContainer.style.transition = 'opacity 2s ease';
        chatContainer.style.opacity = '0';
        chatHideTimer = setTimeout(() => {
            chatContainer.style.display = 'none';
            chatContainer.style.opacity = '1';
            chatHideTimer = null;
        }, 2000);
    }
    
    if (gameStarted && !isDeadLocal) {
        try { document.body.requestPointerLock(); } catch (e) {}
    }
}

function setupExitButton() {
    const oldBtn = document.getElementById('logout-btn');
    if (oldBtn) {
        const newBtn = oldBtn.cloneNode(true);
        newBtn.textContent = 'EXIT';
        newBtn.addEventListener('click', openLeaveConfirm);
        oldBtn.replaceWith(newBtn);
        return;
    }
    if (document.getElementById('exit-btn')) return;
    const btn = document.createElement('button');
    btn.id = 'exit-btn';
    btn.textContent = 'EXIT';
    btn.style.position = 'absolute';
    btn.style.top = '20px';
    btn.style.right = '20px';
    btn.style.background = '#ff3333';
    btn.style.color = 'white';
    btn.style.border = 'none';
    btn.style.padding = '8px 14px';
    btn.style.fontWeight = 'bold';
    btn.style.borderRadius = '5px';
    btn.style.cursor = 'pointer';
    btn.style.zIndex = '100';
    btn.style.fontFamily = 'monospace';
    btn.style.display = 'none';
    btn.style.boxShadow = '0 2px 5px rgba(0,0,0,0.5)';
    btn.addEventListener('click', openLeaveConfirm);
    document.body.appendChild(btn);
}

// 🚪 LEAVE CONFIRM — EXIT dabao to pehle poocho: "Are you sure!"
// "No penalty for leaving this match" — bas score save nahi hoga.
function openLeaveConfirm() {
    try {
        if (document.getElementById('leave-confirm')) return; // pehle se khula hai.
        if (!gameStarted) { exitToLobby(); return; } // game me nahi — seedha lobby.
        const pop = document.createElement('div');
        pop.id = 'leave-confirm';
        pop.style.cssText = 'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,0.6);z-index:1000000;font-family:monospace;';
        pop.innerHTML = `
            <div style="background:#0a1740;border:1px solid #444;border-radius:12px;padding:18px;width:320px;max-width:86vw;color:white;text-align:center;box-shadow:0 10px 40px rgba(0,0,0,0.6);">
                <div style="font-size:16px;font-weight:900;">Are you sure!</div>
                <div style="font-size:13px;color:#ccc;margin-top:10px;line-height:1.6;">No penalty for leaving this match.<br>Your score will not be saved.</div>
                <div style="display:flex;gap:8px;margin-top:16px;">
                    <button id="leave-confirm-yes" style="flex:1;padding:10px;font-size:13px;font-weight:900;background:#ff4444;color:#fff;border:none;border-radius:6px;cursor:pointer;">✅ Yes, Leave</button>
                    <button id="leave-confirm-no" style="flex:1;padding:10px;font-size:13px;font-weight:900;background:#334155;color:#fff;border:none;border-radius:6px;cursor:pointer;">Cancel</button>
                </div>
            </div>`;
        document.body.appendChild(pop);
        pop.addEventListener('click', (e) => { if (e.target === pop) closeLeaveConfirm(); });
        document.getElementById('leave-confirm-yes').addEventListener('click', () => { closeLeaveConfirm(); exitToLobby(); });
        document.getElementById('leave-confirm-no').addEventListener('click', closeLeaveConfirm);
        // Pointer lock chhoro taake buttons click ho sakein.
        try { document.exitPointerLock(); } catch (e) {}
    } catch (e) {}
}
function closeLeaveConfirm() {
    try { const pop = document.getElementById('leave-confirm'); if (pop) pop.remove(); } catch (e) {}
}

function exitToLobby() {
    try { document.exitPointerLock(); } catch (e) {}
    if (isScoped) setScope(false); // 🔭 Lobby wapis to scope band karo.
    gameStarted = false;
    myTeam = null;
    if (isParkourMap) { isParkourMap = false; currentWeapon = 1; }
    parkourRunStartAt = 0;
    try { updateParkourTimerHud(); } catch (e) {}
    // 🗺️ Custom map game khatam — custom map ke blocks hatao, editor ki map wapas lao.
    try { clearCustomMapGame(); } catch (e) {}
    // 🎮 Friends ko batao: main lobby me wapis aa gaya (unki list me 'Lobby me' dikhega).
    try { socket.emit('playerState', { inGame: false }); } catch (e) {}
    isLocked = false;
    isDeadLocal = false;
    isMouseHeld = false;
    stopAutoShotSounds(); // 🔫 Lobby wapis to AR-9 ki awaz band.
    // 📱 Mobile controls chhupao (lobby me joystick/buttons nahi chahiye).
    try {
        const _mUI = document.getElementById('mobile-controls-ui');
        if (_mUI) _mUI.remove();
        joystickTouchId = null; lookTouchId = null;
        mobileMoveX = 0; mobileMoveZ = 0;
        if (mobileChatOpen) { mobileChatOpen = false; const _cc = document.getElementById('chat-container'); if (_cc) _cc.style.display = 'none'; }
    } catch (e) {}
    moveForward = false; moveBackward = false; moveLeft = false; moveRight = false;
    isCrouching = false;
    if (velocity) velocity.set(0, 0, 0);
    myHealth = 100; myKills = 0; myDeaths = 0; bhopBonus = 0; bhopChain = 0;
    // 🏁 Match beech me chhor diya (EXIT) — pending rewards zaya (save nahi honge).
    try { discardMatchRewards(); } catch (e) {}
    try { hideMatchResults(); } catch (e) {}
    if (typeof hideRespawnScreen === 'function') hideRespawnScreen();
    try { clearBots(); } catch (e) {} // 🤖 Bots registry clear (meshes neeche wale loop se hatenge).
    Object.keys(otherPlayers).forEach((id) => {
        if (scene) {
            if (otherPlayers[id].mesh) scene.remove(otherPlayers[id].mesh);
            if (otherPlayers[id].nameTag) scene.remove(otherPlayers[id].nameTag);
        }
        delete otherPlayers[id];
    });
    targets = [];
    inGameGunGroups = [];
    if (typeof closeInGameGunEditor === 'function') closeInGameGunEditor();
    const chatMessages = document.getElementById('chat-messages');
    if (chatMessages) chatMessages.innerHTML = '';
    const blocker = document.getElementById('blocker');
    if (blocker) blocker.style.display = 'none';
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) logoutBtn.style.display = 'none';
    const exitBtn = document.getElementById('exit-btn');
    if (exitBtn) exitBtn.style.display = 'none';
    const emoteBarEl = document.getElementById('emote-bar');
    if (emoteBarEl) emoteBarEl.style.display = 'none';
    try { stopEmote(); } catch (e) {} // 😂 Lobby wapas to emote band.
    if (camera) camera.position.set(0, playerHeight, 0);
    if (socket && typeof socket.disconnect === 'function') {
        try { socket.disconnect(); } catch (e) {}
    }
    const auth = window.firebaseAuth;
    const currentUser = auth ? auth.currentUser : null;
    if (currentUser) {
        showGoogleNamePrompt(currentUser);
    } else {
        initNamePrompt();
    }
    updateHUD();
}

function appendChatMessage(sender, text, color = 'white') {
    const chatMessages = document.getElementById('chat-messages');
    if (!chatMessages) return;

    const msgDiv = document.createElement('div');
    msgDiv.style.color = color;
    msgDiv.style.wordBreak = 'break-word';
    
    if (sender) {
        msgDiv.innerHTML = `<span style="font-weight: bold; color: white;">${sender}:</span> ${text}`;
    } else {
        msgDiv.innerHTML = `<span style="font-weight: bold; color: ${color};">${text}</span>`;
    }

    chatMessages.appendChild(msgDiv);

    if (chatMessages.children.length > 8) {
        chatMessages.removeChild(chatMessages.children[0]);
    }

    chatMessages.scrollTop = chatMessages.scrollHeight;
}

// 🌄 Realistic lobby background — flat blue ki jagah sunset sky, zameen,
// fog, trees, rocks, mountains, clouds aur sun. Sab procedural (koi
// external image nahi), sirf lobbyScene me — game scene ko nahi chhoota.
// Camera fixed hai (0,1.4,3.4) aur character ko dekh raha hai, is liye
// scenery character ke peeche (-Z) aur sides par hai, camera ke saamne nahi.
// Sky gradient ko canvas par draw karo (palette = 6 colours).
function drawSkyGradient(ctx, palette) {
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    for (let i = 0; i < 6; i++) g.addColorStop(SKY_STOPS[i], palette[i]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 4, 512);
}
// 🌇 Sunset sky gradient (lobby + game dono me SAME) — canvas texture.
// Deep blue upar, warm golden horizon. Lobby aur game ek hi helper use
// karte hain taake aasman bilkul ek jaisa dikhe.
function makeSunsetSkyTexture() {
    const c = document.createElement('canvas');
    c.width = 4; c.height = 512;
    drawSkyGradient(c.getContext('2d'), SKY_PALETTES.sunset);
    return new THREE.CanvasTexture(c);
}


// 🌳 REAL TREE — trunk + gol patte (icosahedron blobs), cone nahi.
// Canopy alag group me hai taake hawa se hil sake (updateTreeSway).
// Scale `s` se poora tree bara/chhota hota hai (lobby chhota, game bara).
function buildRealTree(s) {
    const t = new THREE.Group();
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4a2f, roughness: 1 });
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.22, 1.7, 7), trunkMat);
    trunk.position.y = 0.85;
    trunk.castShadow = true;
    t.add(trunk);
    // Chhoti tehniyaan (branches) — trunk se canopy tak.
    [[0.35, 1.5, 0.5], [-0.3, 1.6, -0.4]].forEach(([bx, by, bz]) => {
        const br = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.9, 5), trunkMat);
        br.position.set(bx, by, bz);
        br.rotation.z = bx > 0 ? -0.5 : 0.5;
        br.castShadow = true;
        t.add(br);
    });
    const canopy = new THREE.Group();
    canopy.position.y = 2.6;
    const greens = [0x2e5d33, 0x3a7040, 0x256b2e, 0x4a7a3a];
    const blobs = [[0, 0.35, 0, 1.05], [0.7, 0.05, 0.25, 0.75], [-0.65, 0.1, -0.2, 0.8], [0.15, -0.05, 0.65, 0.7], [-0.2, 0.0, -0.65, 0.72], [0.05, 0.95, -0.05, 0.7]];
    blobs.forEach(([x, y, z, r], i) => {
        const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), new THREE.MeshStandardMaterial({ color: greens[i % greens.length], roughness: 1, flatShading: true }));
        leaf.position.set(x, y, z);
        leaf.scale.y = 0.85;
        leaf.castShadow = true;
        canopy.add(leaf);
    });
    canopy.userData.phase = Math.random() * Math.PI * 2;
    t.add(canopy);
    treeCanopies.push(canopy);
    t.scale.setScalar(s);
    return t;
}
// 🌳 Trees hawa se hilein — canopy (patte) halka jhoole, trunk khada rahe.
// Har tree ki apni phase hai, taake saare ek saath na hilein.
function updateTreeSway() {
    if (!treeCanopies || !treeCanopies.length) return;
    const t = performance.now() / 1000;
    for (let i = 0; i < treeCanopies.length; i++) {
        const c = treeCanopies[i];
        if (!c) continue;
        const ph = c.userData.phase || 0;
        c.rotation.z = Math.sin(t * 0.9 + ph) * 0.045;
        c.rotation.x = Math.cos(t * 0.7 + ph) * 0.03;
    }
}

function buildLobbyEnvironment() {
    if (!lobbyScene || (lobbyScene.userData && lobbyScene.userData._envBuilt)) return;
    try { lobbyScene.userData._envBuilt = true; } catch (e) {}
    // 1) Sky gradient (canvas) — sunset: deep blue upar, warm golden horizon.
    try {
        lobbyScene.background = makeSunsetSkyTexture();
    } catch (e) {
        lobbyScene.background = new THREE.Color(0x2e4a7a);
    }
    // 2) Fog — door ki zameen aur mountains warm horizon me ghul jayen.
    try { lobbyScene.fog = new THREE.Fog(0xe8956d, 10, 38); } catch (e) {}
    // 3) Ground — bara grass circle (character ka platform uske upar hai).
    try {
        const ground = new THREE.Mesh(
            new THREE.CircleGeometry(40, 48),
            new THREE.MeshStandardMaterial({ color: 0x4a7a3f, roughness: 1, metalness: 0 })
        );
        ground.rotation.x = -Math.PI / 2;
        ground.position.y = 0;
        lobbyScene.add(ground);
    } catch (e) {}
    // 4) Trees — REAL (trunk + gol patte), hawa se hilte hain (updateTreeSway).
    try {
        const treeSpots = [[-5, -4, 1.1], [5.5, -5, 1.3], [-7, -8, 1.0], [7, -9, 1.2], [-4, -10, 0.9], [4, -12, 1.1], [-9, -3, 1.0], [9, -2, 1.2]];
        treeSpots.forEach(([x, z, s]) => {
            const t = buildRealTree(s);
            t.position.set(x, 0, z);
            lobbyScene.add(t);
        });
    } catch (e) {}
    // 5) Rocks — chhote grey pathar, zameen par bikhre hue.
    try {
        const rockMat = new THREE.MeshStandardMaterial({ color: 0x8a8a8a, roughness: 1 });
        const rockSpots = [[-2.5, -3, 0.5], [3, -2.5, 0.4], [-3.5, -6, 0.6], [2, -7, 0.5], [6, -3, 0.45]];
        rockSpots.forEach(([x, z, s]) => {
            const r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.5, 0), rockMat);
            r.position.set(x, 0.15, z);
            r.scale.set(s, s * 0.6, s);
            r.rotation.y = x * 1.3;
            lobbyScene.add(r);
        });
    } catch (e) {}
    // 6) Mountains — door bade cones, sky ke against silhouette.
    try {
        const mtnMat = new THREE.MeshStandardMaterial({ color: 0x2a3a5c, roughness: 1 });
        const mtnSpots = [[-18, -20, 12, 9], [15, -24, 14, 11], [-5, -28, 16, 13], [22, -18, 10, 8]];
        mtnSpots.forEach(([x, z, r, h]) => {
            const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 5), mtnMat);
            m.position.set(x, h / 2 - 0.5, z);
            lobbyScene.add(m);
        });
    } catch (e) {}
    // 7) Clouds — safed flattened spheres, upar aasman me.
    try {
        const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.9 });
        const cloudSpots = [[-8, 8, -15], [6, 9, -18], [0, 10, -22], [-14, 7, -10], [12, 8, -12]];
        cloudSpots.forEach(([x, y, z]) => {
            const cl = new THREE.Group();
            [[0, 0, 0, 1.4], [1.3, 0.15, 0.3, 1.0], [-1.2, 0.1, -0.2, 0.9]].forEach(([ox, oy, oz, s]) => {
                const puff = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), cloudMat);
                puff.position.set(ox, oy, oz);
                puff.scale.set(s, s * 0.45, s);
                cl.add(puff);
            });
            cl.position.set(x, y, z);
            lobbyScene.add(cl);
        });
    } catch (e) {}
    // 8) Sun — warm disc + soft glow, horizon ke paas right side par.
    try {
        const sun = new THREE.Mesh(new THREE.CircleGeometry(1.2, 32), new THREE.MeshBasicMaterial({ color: 0xffd27a }));
        sun.position.set(9, 3.5, -20);
        sun.lookAt(0, 1.4, 3.4);
        lobbyScene.add(sun);
        const glow = new THREE.Mesh(new THREE.CircleGeometry(2.6, 32), new THREE.MeshBasicMaterial({ color: 0xff9e5e, transparent: true, opacity: 0.3 }));
        glow.position.set(9, 3.5, -20.1);
        glow.lookAt(0, 1.4, 3.4);
        lobbyScene.add(glow);
    } catch (e) {}
}

// 🌇 Game ka environment — lobby jaisa hi (sunset sky, trees, mountains,
// rocks, clouds, sun). Lobby wala buildLobbyEnvironment() chhote scene ke
// liye hai; ye game wale bade arena (500x500) ke scale par hai. Trees aur
// mountains deewaron (±250) ke BAHAR hain taake khelne me rukawat na bane;
// trees itne lambe hain ke unke upar wale hisse 10m deewaron ke upar se dikhte hain.
function ensureWorldGroup() {
    if (!worldGroup && scene) {
        worldGroup = new THREE.Group();
        worldGroup.name = 'worldGroup';
        scene.add(worldGroup);
    }
    return worldGroup;
}
// 🌌 Void isolation — har frame mode ke hisab se groups dikhao/chhupao:
// WorldX game = worldGroup ON, editorGroup OFF. Editor/playtest/custom
// map = worldGroup OFF (mountains/arena nahi), editorGroup ON. Lobby =
// dono OFF (lobbyScene alag render hota hai). Editor me doosre
// players/bots bhi nahi dikhenge (alag void).
function updateVoidVisibility() {
    try {
        const inWorldX = gameStarted && !isEditorMode && !isCustomMapGame;
        if (worldGroup) worldGroup.visible = inWorldX;
        const inEditorVoid = isEditorMode || (gameStarted && isCustomMapGame);
        if (editorGroup) editorGroup.visible = inEditorVoid;
        if (isEditorMode && typeof otherPlayers !== 'undefined') {
            Object.keys(otherPlayers).forEach((id) => {
                const p = otherPlayers[id];
                if (p && p.mesh) p.mesh.visible = false;
                if (p && p.nameTag) p.nameTag.visible = false;
            });
        }
    } catch (e) {}
}
function buildGameEnvironment() {
    if (!scene || (scene.userData && scene.userData._envBuilt)) return;
    try { scene.userData._envBuilt = true; } catch (e) {}
    // 1) Sky — lobby wali sunset gradient (shared helper, bilkul same).
    // Game ka sky DYNAMIC hai: day/night cycle is canvas ko dobara draw
    // karta hai (updateGameSky), is liye canvas/ctx/texture globals me rakhe.
    try {
        gameSkyCanvas = document.createElement('canvas');
        gameSkyCanvas.width = 4; gameSkyCanvas.height = 512;
        gameSkyCtx = gameSkyCanvas.getContext('2d');
        gameSkyTexture = new THREE.CanvasTexture(gameSkyCanvas);
        scene.background = gameSkyTexture;
        updateGameSky(0); // shuruaat sunrise (dawn) par
    } catch (e) { scene.background = new THREE.Color(0x2e4a7a); }
    // 2) Fog — HATA DIYA (Jimmy: dekhne par ajeeb si light lagti thi).
    // Game me ab koi fog nahi — door tak sab saaf dikhega. Lobby ki fog
    // (lobbyScene, 10-38) waisi hi hai, usay haath nahi lagaya.
    // 3) Trees — REAL (trunk + gol patte), hawa se hilte hain (updateTreeSway).
    try {
        const treeSpots = [
            // Bahar wale (16) — deewaron ke bahar, lambe (scale 4.5-5.5).
            [-265, -80, 5.0], [265, -120, 5.5], [-260, 100, 4.5], [262, 60, 5.0],
            [-120, -265, 5.5], [90, -262, 5.0], [-40, 265, 4.5], [150, 262, 5.0],
            [-265, -200, 4.5], [265, 200, 5.0], [-200, -262, 5.5], [200, -265, 4.5],
            [-180, 262, 5.0], [60, 265, 5.5], [265, -40, 4.5], [-262, 180, 5.0],
            // Andar wale (6) — boundary ke andar, deewaron/konon ke paas,
            // centre (spawn) se door. Chhote (scale 2.5-3.5) taake paas se
            // theek lagen — bahar walon jitne lambe andar ajeeb lagte.
            [-220, -200, 3.0], [210, -180, 2.5], [-190, 190, 3.5],
            [200, 210, 3.0], [-80, -220, 2.5], [100, 220, 3.0]
        ];
        treeSpots.forEach(([x, z, s]) => {
            const t = buildRealTree(s);
            t.position.set(x, 0, z);
            ensureWorldGroup().add(t);
        });
    } catch (e) {}
    // 4) Rocks — bade boulders, arena ke kinaron par (deewaron ke paas).
    try {
        const rockMat = new THREE.MeshStandardMaterial({ color: 0x8a8a8a, roughness: 1 });
        const rockSpots = [[-235, -235, 4.0], [235, -235, 4.5], [-235, 235, 4.0], [235, 235, 5.0], [-100, -238, 3.5], [120, 238, 4.0]];
        rockSpots.forEach(([x, z, s]) => {
            const r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.5, 0), rockMat);
            r.position.set(x, 0.15, z);
            r.scale.set(s, s * 0.6, s);
            r.rotation.y = x * 1.3;
            r.castShadow = true; // 🌑 Pathar ka shadow
            ensureWorldGroup().add(r);
        });
    } catch (e) {}
    // 5) Mountains — door bade cones, chaaron taraf horizon par.
    try {
        const mtnMat = new THREE.MeshStandardMaterial({ color: 0x2a3a5c, roughness: 1 });
        const mtnSpots = [[-320, -180, 90, 110], [300, -260, 100, 130], [-180, -330, 110, 140], [220, -320, 80, 100], [-330, 120, 95, 120], [330, 80, 85, 105], [60, 340, 110, 135], [-80, 330, 90, 115]];
        mtnSpots.forEach(([x, z, r, h]) => {
            const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 5), mtnMat);
            m.position.set(x, h / 2 - 0.5, z);
            m.castShadow = true; // 🌑 Pahad ka shadow (shadow camera ki range me ho to)
            ensureWorldGroup().add(m);
        });
    } catch (e) {}
    // 6) Clouds — upar aasman me, bade aur chaaron taraf (fog se upar).
    try {
        const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.9, fog: false });
        const cloudSpots = [[-180, 90, -220], [150, 100, -260], [0, 110, -300], [-260, 85, -60], [240, 95, -80], [200, 90, 220], [-200, 100, 200], [40, 105, 280]];
        cloudSpots.forEach(([x, y, z]) => {
            const cl = new THREE.Group();
            [[0, 0, 0, 1.4], [1.3, 0.15, 0.3, 1.0], [-1.2, 0.1, -0.2, 0.9]].forEach(([ox, oy, oz, s]) => {
                const puff = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), cloudMat);
                puff.position.set(ox, oy, oz);
                puff.scale.set(s, s * 0.45, s);
                cl.add(puff);
            });
            cl.position.set(x, y, z);
            cl.scale.setScalar(14);
            ensureWorldGroup().add(cl);
        });
    } catch (e) {}
    // 7) Sun — warm disc + soft glow, horizon ke paas (fog se upar).
    // Pahadon ke beech wali khaali jagah par hai taake dikhe. Position
    // day/night cycle (updateDayNight) har frame set karta hai.
    try {
        gameSun = new THREE.Mesh(new THREE.CircleGeometry(20, 32), new THREE.MeshBasicMaterial({ color: 0xffd27a, fog: false }));
        gameSun.position.set(320, 0, -320);
        gameSun.lookAt(0, 10, 0);
        ensureWorldGroup().add(gameSun);
        gameSunGlow = new THREE.Mesh(new THREE.CircleGeometry(45, 32), new THREE.MeshBasicMaterial({ color: 0xff9e5e, transparent: true, opacity: 0.3, fog: false }));
        gameSunGlow.position.set(320, 0, -321);
        gameSunGlow.lookAt(0, 10, 0);
        ensureWorldGroup().add(gameSunGlow);
    } catch (e) {}
    // 8) Moon — raat me, sun ke bilkul opposite (Minecraft jaisi).
    // Texture: Jimmy ki moon photo (moon-texture.webp, game folder me honi chahiye).
    // 🌙 SPRITE — moon hamesha screen ke parallel rehta hai, is liye kabhi
    // OVAL nahi hota (Mesh + lookAt/rotateZ se tilt ho jata tha). Sprite ka
    // quad hamesha camera ki taraf hota hai, texture gol hai to moon 100% gol.
    try {
        const moonTex = new THREE.TextureLoader().load('moon-texture.webp');
        // transparent: true — texture ke transparent kinare/corner kaale na dikhein.
        const moonMat = new THREE.SpriteMaterial({ map: moonTex, transparent: true, fog: false, depthWrite: false });
        gameMoon = new THREE.Sprite(moonMat);
        gameMoon.scale.set(40, 40, 1); // 🌙 MOTA chaand — diameter 40 (pehle 28, patla lagta tha)
        // 🌙 Moon hamesha glow se UPAR dikhe (black circle kabhi na dikhe).
        gameMoon.renderOrder = 10;
        gameMoon.position.set(-320, -100, -320);
        gameMoon.visible = false;
        ensureWorldGroup().add(gameMoon);
    } catch (e) {}
    // 🌙 Moon glow — soft halo (radial gradient, centre halka neela -> kinare transparent).
    // Sprite bhi, taake glow bhi hamesha gol rahe (Mesh wala glow bhi tilt ho sakta tha).
    try {
        const glowCanvas = document.createElement('canvas');
        glowCanvas.width = 256; glowCanvas.height = 256;
        const gctx = glowCanvas.getContext('2d');
        const grad = gctx.createRadialGradient(128, 128, 0, 128, 128, 128);
        grad.addColorStop(0, 'rgba(190, 210, 255, 0.55)');
        grad.addColorStop(0.35, 'rgba(160, 185, 240, 0.22)');
        grad.addColorStop(1, 'rgba(140, 170, 230, 0)');
        gctx.fillStyle = grad;
        gctx.fillRect(0, 0, 256, 256);
        gameMoonGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(glowCanvas), transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
        gameMoonGlow.scale.set(110, 110, 1); // diameter 110 (moon 40 ka halo, pehle 80)
        gameMoonGlow.renderOrder = 5; // glow moon ke peeche rahe.
        gameMoonGlow.position.set(-320, -100, -321);
        gameMoonGlow.visible = false;
        ensureWorldGroup().add(gameMoonGlow);
    } catch (e) {}
    // 9) Stars — raat me nazar aate hain (Minecraft jaisi), din me gayab.
    try {
        const starGeo = new THREE.BufferGeometry();
        const starPos = [];
        for (let i = 0; i < 400; i++) {
            const a = Math.random() * Math.PI * 2;
            const el = Math.random() * Math.PI * 0.45 + 0.05;
            const r = 750;
            starPos.push(Math.cos(a) * Math.cos(el) * r, Math.sin(el) * r, Math.sin(a) * Math.cos(el) * r);
        }
        starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
        gameStars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false }));
        gameStars.visible = false;
        ensureWorldGroup().add(gameStars);
    } catch (e) {}
    // 10) Grass — Minecraft jaisi tall grass. Upar se dekho to PLUS (+) lagti
    // hai (do crossed planes, 90° par), side se grass ke patte dikhte hain.
    // Hawa se halki halki hilti hai (updateGrassSway, animate se har frame).
    try {
        const grassCanvas = document.createElement('canvas');
        grassCanvas.width = 128; grassCanvas.height = 128;
        const gctx = grassCanvas.getContext('2d');
        // Grass blades — neeche se upar, alag alag unchai/rang/jhukao.
        const bladeColors = ['#1e6b1e', '#2a8a2a', '#3aa83a', '#57c257', '#7ed07e', '#a8d94a'];
        for (let i = 0; i < 18; i++) {
            const bx = 6 + Math.random() * 116;
            const bh = 55 + Math.random() * 65; // blade height
            const lean = (Math.random() - 0.5) * 22; // jhukao (left/right)
            const bw = 5 + Math.random() * 5; // blade width
            gctx.fillStyle = bladeColors[Math.floor(Math.random() * bladeColors.length)];
            gctx.beginPath();
            gctx.moveTo(bx - bw / 2, 128);
            gctx.lineTo(bx + lean, 128 - bh);
            gctx.lineTo(bx + bw / 2, 128);
            gctx.closePath();
            gctx.fill();
        }
        const grassTex = new THREE.CanvasTexture(grassCanvas);
        const grassMat = new THREE.MeshStandardMaterial({ map: grassTex, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 1 });
        const grassGeo = new THREE.PlaneGeometry(0.9, 0.9);
        gameGrassTufts = [];
        for (let i = 0; i < 100; i++) {
            // Centre ke paas ghani, door halki (spawn area me dikhe).
            const range = Math.random() < 0.6 ? 110 : 230;
            const gx = (Math.random() - 0.5) * 2 * range;
            const gz = (Math.random() - 0.5) * 2 * range;
            if (Math.abs(gx) < 4 && Math.abs(gz) < 4) continue; // spawn point khaali
            const tuft = new THREE.Group();
            const p1 = new THREE.Mesh(grassGeo, grassMat);
            p1.position.y = 0.45; // plane ka centre upar, base zameen par (pivot neeche, sway upar se zyada)
            const p2 = new THREE.Mesh(grassGeo, grassMat);
            p2.position.y = 0.45;
            p2.rotation.y = Math.PI / 2; // cross — upar se PLUS (+)
            tuft.add(p1); tuft.add(p2);
            tuft.position.set(gx, 0, gz);
            tuft.rotation.y = Math.random() * Math.PI; // har tuft alag angle
            const s = 0.8 + Math.random() * 0.5; // size 0.8–1.3
            tuft.scale.set(s, s, s);
            tuft.userData.phase = Math.random() * Math.PI * 2; // sway phase
            ensureWorldGroup().add(tuft);
            gameGrassTufts.push(tuft);
        }
    } catch (e) {}
}

// 🌿 Grass hawa se halki halki hile — har tuft apni phase par, taake
// saari grass ek saath na jhuke (hawa ki lehar jaisa lage).
function updateGrassSway() {
    if (!gameGrassTufts || !gameGrassTufts.length) return;
    const t = performance.now() / 1000;
    for (let i = 0; i < gameGrassTufts.length; i++) {
        const tuft = gameGrassTufts[i];
        if (!tuft) continue;
        const ph = tuft.userData.phase || 0;
        tuft.rotation.z = Math.sin(t * 1.4 + ph) * 0.05; // halki lean
        tuft.rotation.x = Math.cos(t * 1.1 + ph) * 0.035;
    }
}

// 🌇 Day/night helpers — do rangon ke beech smooth blend.
function lerpHexInto(hexA, hexB, t) {
    _skyC1.set(hexA); _skyC2.set(hexB);
    _skyC1.lerp(_skyC2, Math.max(0, Math.min(1, t)));
    return _skyC1;
}
// Sun ki unchai (e: -1 aadhi raat .. 0 horizon .. 1 dopahar) se sky palette.
function blendSkyPalette(e) {
    const night = SKY_PALETTES.night, sunset = SKY_PALETTES.sunset, day = SKY_PALETTES.day;
    let from, to, t;
    if (e < 0.05) { // raat -> sunset (e: -0.25 -> 0.05)
        from = night; to = sunset;
        t = (e + 0.25) / 0.3;
    } else { // sunset -> din (e: 0.05 -> 0.55)
        from = sunset; to = day;
        t = (e - 0.05) / 0.5;
    }
    t = Math.max(0, Math.min(1, t));
    const out = [];
    for (let i = 0; i < 6; i++) {
        _skyC1.set(from[i]); _skyC2.set(to[i]);
        _skyC1.lerp(_skyC2, t);
        out.push('#' + _skyC1.getHexString());
    }
    return out;
}
// Game ka sky dobara draw karo (sun ki unchai ke hisaab se).
function updateGameSky(e) {
    if (!gameSkyCtx || !gameSkyTexture) return;
    try {
        drawSkyGradient(gameSkyCtx, blendSkyPalette(e));
        gameSkyTexture.needsUpdate = true;
    } catch (err) {}
}

// 🌞🌙 Day/night cycle — Minecraft-style (10-min game cycle, NOT real 24h).
// Sun purab se nikalta hai, dopahar upar, maghrib me doobta hai; raat ko
// moon aata hai + taare. Roshni ka mood badalta hai: din bright, sunset
// orange, raat dim blue (moonlight). Har frame animate() se chalti hai.
function updateDayNight(dt) {
    if (!scene) return;
    gameTime += dt;
    const theta = (gameTime / DAY_NIGHT_CYCLE) * Math.PI * 2; // 0..2π
    const sunE = Math.sin(theta); // sun ki unchai: -1..1
    const R = 320;
    // ☀️ Sun hamesha player ko dekh raha hai — orbit player par centred hai
    // (player.x / player.y se), aur disc har frame player ki taraf murti hai.
    // Asli sun ki tarah: player jahan bhi jaye, sun usi relative direction me.
    const px = camera ? camera.position.x : 0;
    const pz = camera ? camera.position.z : 0;
    const sunX = px + Math.cos(theta) * R;
    const sunY = Math.sin(theta) * R;
    const moonTheta = theta + Math.PI; // moon sun ke opposite
    const moonX = px + Math.cos(moonTheta) * R;
    const moonY = Math.sin(moonTheta) * R;
    // Sun/moon ki position — horizon se neeche ho to chhupa do.
    if (gameSun) {
        gameSun.position.set(sunX, sunY, pz);
        if (camera) gameSun.lookAt(camera.position);
        gameSun.visible = sunY > -10;
    }
    if (gameSunGlow) {
        gameSunGlow.position.set(sunX, sunY, pz);
        if (camera) gameSunGlow.lookAt(camera.position);
        gameSunGlow.visible = sunY > -10;
    }
    if (gameMoon) {
        gameMoon.position.set(moonX, moonY, pz);
        // 🌙 Set hote hote ghume — Sprite ka material.rotation = texture roll.
        // Sprite ka quad hamesha screen-parallel hai, is liye moon 100% gol
        // rehta hai (Mesh + rotateZ se bhi tilt ho sakta tha).
        try { if (gameMoon.material) gameMoon.material.rotation = moonTheta; } catch (e) {}
        gameMoon.visible = moonY > -10;
    }
    if (gameMoonGlow) {
        gameMoonGlow.position.set(moonX, moonY, pz);
        gameMoonGlow.visible = moonY > -10;
    }
    // Taare raat me fade-in (din me gayab).
    if (gameStars) {
        const starAmt = Math.max(0, Math.min(1, (-sunE - 0.05) / 0.4));
        gameStars.material.opacity = starAmt;
        gameStars.visible = starAmt > 0.01;
    }
    // Roshni ka mood: din (1) <-> raat (0).
    const dayAmt = Math.max(0, Math.min(1, (sunE - 0.05) / 0.5));
    // Directional (sun/moon) — rang + intensity + position (shadow ka rukh).
    if (gameDirLight) {
        if (sunE >= 0.05) { // din: sunset orange -> warm white
            gameDirLight.color.copy(lerpHexInto(0xff9e5e, 0xfff2d9, dayAmt));
        } else { // raat: moon blue -> sunset orange
            gameDirLight.color.copy(lerpHexInto(0x8fa8d8, 0xff9e5e, Math.max(0, Math.min(1, (sunE + 0.25) / 0.3))));
        }
        gameDirLight.intensity = 0.25 + 0.45 * dayAmt; // raat 0.25, din 0.7
        // Light player ke peeche (sun/moon ki direction me) — shadow camera
        // player par centred rahe. Direction sun/moon wali hi hai.
        // 🌅 Sunset/sunrise par direction ek dum na badle — sun se moon ki
        // taraf smoothly blend karo (warna shadows ek dum flip hote hain aur
        // chehra/camera look badla lagta hai). sunE 0.2 se -0.2 tak blend
        // (~38 sec, smoothstep). Light ki position smoothly ek taraf se
        // doosri taraf jati hai (seedha upar se guzarte hue) — normalize
        // NAHI karte, warna midpoint par direction ek dum flip ho jati hai.
        const blendT = Math.max(0, Math.min(1, (0.2 - sunE) / 0.4));
        const smoothT = blendT * blendT * (3 - 2 * blendT);
        const ldx = Math.cos(theta) + (Math.cos(moonTheta) - Math.cos(theta)) * smoothT;
        const ldy = Math.sin(theta) + (Math.sin(moonTheta) - Math.sin(theta)) * smoothT;
        gameDirLight.position.set(px + ldx * 150, Math.max(ldy * 150, 12), pz);
        gameDirLight.target.position.set(px, 0, pz);
    }
    // Ambient — din bright, raat dim blue.
    if (gameAmbientLight) {
        if (sunE >= 0.05) gameAmbientLight.color.copy(lerpHexInto(0xffd9b0, 0xffffff, dayAmt));
        else gameAmbientLight.color.copy(lerpHexInto(0x334466, 0xffd9b0, Math.max(0, Math.min(1, (sunE + 0.25) / 0.3))));
        gameAmbientLight.intensity = 0.15 + 0.35 * dayAmt; // raat 0.15, din 0.5
    }
    // Fog ka rang — hata diya (game me fog hi nahi hai ab).
    // Sky dobara draw karo — har frame nahi, har 0.5 sec (canvas redraw mehenga hai).
    dayNightSkyTimer += dt;
    if (dayNightSkyTimer > 0.5) {
        dayNightSkyTimer = 0;
        updateGameSky(sunE);
    }
}

function createLobbyCharacter() {
    try {
        if (lobbyCharacter) return;
        if (typeof createSteveCharacter !== 'function') return;
        if (!lobbyScene) {
            lobbyScene = new THREE.Scene();
            buildLobbyEnvironment();
            // Roshni itni ke sab kuch saaf dikhe, lekin character white na glow kare.
            // Pehle ambient 0.9 + directional 1.2 tha (bohat zyada, rang dhul jate the).
            lobbyScene.add(new THREE.AmbientLight(0xffffff, 0.5));
            const dl = new THREE.DirectionalLight(0xffffff, 0.7);
            dl.position.set(2, 4, 3);
            lobbyScene.add(dl);
            const platform = new THREE.Mesh(new THREE.CircleGeometry(0.65, 32), new THREE.MeshBasicMaterial({ color: 0x050a20 }));
            lobbyPlatform = platform;
            platform.scale.set((lobbyPlayerSize / 0.5) * lobbyShadowScale, (lobbyPlayerSize / 0.5) * lobbyShadowScale, 1);
            platform.rotation.x = -Math.PI / 2;
            platform.position.y = 0.01;
            lobbyScene.add(platform);
            lobbyCamera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
            lobbyCamera.position.set(0, isMobile ? 1.5 : 1.4, isMobile ? 4.2 : 3.4); // 📱 Mobile: camera peeche (character chhota, poora dikhe).
            lobbyCamera.lookAt(0, lobbyPlayerSize * PLAYER_HEIGHT_RATIO, 0);
        }
        const steve = createSteveCharacter('lobby');
        lobbySteveParts = steve;
        
        const group = steve.group;
        group.position.set(0, 0, 0);
        group.rotation.set(0, lobbyPlayerRotate * Math.PI / 180, 0);
        setPlayerScale(group, lobbyPlayerSize);
        
        applyCustomTransformsToParts(lobbySteveParts);

        // Lobby gun, image jaisi pose: seene ke saamne, bilkul horizontal,
        // muzzle viewer ke right side par, aur haathon se aage (z 0.62)
        // taake gun haath ke peeche ghusi hui na lage. Gun group ka origin
        // gun ke centre par hai (y 0.95), taake GUN SIZE slider gun ko usi
        // jagah par bara/chota kare, neeche na khiskaye. Sirf lobby gun
        // badli hai — in-game gun, arms, legs, size/rotate/shadow waisi hi.
        const gunGroup = new THREE.Group();
        gunGroup.position.set(lobbyGunX, lobbyGunY, lobbyGunZ);
        gunGroup.rotation.set(0, Math.PI / 2, 0);
        gunGroup.scale.set(lobbyGunScale, lobbyGunScale, lobbyGunScale);
        lobbyGunGroup = gunGroup;
        // 🎒 Lobby gun equipped slot-1 gun se (AR-9 ya VITA sniper).
        try { loadEquippedGuns(); } catch (e) {}
        gunGroup.add(equippedGun1 === 'vita' ? buildVitaSniper() : buildAR9Gun());
        group.add(gunGroup);

        // ARMS: yahan koi overwrite NAHI — haath CUSTOM pose me rehte
        // hain (slider/baked values). Pehle yahan gun-hold pose (-0.9, 0,
        // ±0.3) force hota tha, to lobby khulte hi haath galat dikhte the,
        // aur jaisi hi Jimmy koi bhi slider hilata (head bhi), to
        // updatePartProperty → applyCustomTransformsToParts haathon ko
        // custom pose par le aata — is liye haath 'khud sahi ho jate' the.
        // Ab lobby khulte hi haath custom pose me honge, aur slider
        // hilane par bhi wahi rahenge. Gun apni editor position par rehti
        // hai (haath ab bhi aage uthe hain, rotX -0.94 ≈ -0.9).

        lobbyScene.add(group);
        lobbyCharacter = group;
        applyLobbyCrouchPose();
        // 👥 Shared lobby — dost pehle se meri lobby me ho to side pe khade karo.
        try { renderLobbySideChars(); } catch (e) {}
    } catch (e) {}
}

function removeLobbyCharacter() {
    try {
        // 👥 Shared lobby — side characters bhi hatao.
        try { clearLobbySideChars(); } catch (e) {}
        if (lobbyCharacter && lobbyScene) lobbyScene.remove(lobbyCharacter);
        if (lobbyCharacter && scene) scene.remove(lobbyCharacter);
        lobbyCharacter = null;
        lobbySteveParts = null;
        lobbyGunGroup = null;
    } catch (e) {}
}

function applyCustomTransformsToParts(steveObj) {
    if (!steveObj) return;
    try {
        const mapping = {
            head: steveObj.head,
            body: steveObj.body,
            leftArm: steveObj.leftArmGroup,
            rightArm: steveObj.rightArmGroup,
            leftLeg: steveObj.leftLeg,
            rightLeg: steveObj.rightLeg,
            leftElbow: steveObj.leftElbowMesh,
            rightElbow: steveObj.rightElbowMesh,
            leftKnee: steveObj.leftKneeMesh,
            rightKnee: steveObj.rightKneeMesh
        };

        partNames.forEach(name => {
            const part = mapping[name];
            const cfg = lobbyCustomParts[name];
            if (part && cfg) {
                if (name !== 'leftElbow' && name !== 'rightElbow' && name !== 'leftKnee' && name !== 'rightKnee') {
                    // Head 0.5 x 0.5 x 0.5 cube hai (screenshot) — group ki Y scale
                    // (0.9) use dabati hai, is liye head ki Y scale ko 1/0.9 se
                    // compensate karo taake head cube hi rahe.
                    if (name === 'head') part.scale.set(cfg.scale, cfg.scale / PLAYER_HEIGHT_RATIO, cfg.scale);
                    else part.scale.set(cfg.scale, cfg.scale, cfg.scale);
                    part.rotation.set(cfg.rotX, cfg.rotY, cfg.rotZ);
                    if (name === 'head') part.position.set(0, 1.75 + cfg.posY, cfg.posZ);
                    else if (name === 'body') part.position.set(0, 1.125 + cfg.posY, cfg.posZ);
                    else if (name === 'leftArm') part.position.set(-0.375 + cfg.posX, 1.4 + cfg.posY, cfg.posZ);
                    else if (name === 'rightArm') part.position.set(0.375 + cfg.posX, 1.4 + cfg.posY, cfg.posZ);
                    else if (name === 'leftLeg') part.position.set(-0.125 + cfg.posX, 0.75 + cfg.posY, cfg.posZ);
                    else if (name === 'rightLeg') part.position.set(0.125 + cfg.posX, 0.75 + cfg.posY, cfg.posZ);
                } else {
                    // Elbow Bend Rotation
                    part.rotation.set(cfg.rotX, cfg.rotY, cfg.rotZ);
                }
            }
        });
    } catch (e) {}
}

// 🦵 Knee bend (walk + crouch) hamesha peeche ki taraf — taang ke twist
// (leg rotY) se azaad. Seedha rotation.x lagane se shin twist ki taraf
// mud jati hai aur crouch me taange side me bend ho jati hain (Jimmy ki
// screenshot: game me betha player ki taange side par). Quaternion se
// hisaab: total = hip-bend + user-knee, aur knee = hip^-1 * total.
const _kneeEHip = new THREE.Euler();
const _kneeETarget = new THREE.Euler();
const _kneeEUser = new THREE.Euler();
const _kneeQHip = new THREE.Quaternion();
const _kneeQTarget = new THREE.Quaternion();
const _kneeQUser = new THREE.Quaternion();
const _kneeQKnee = new THREE.Quaternion();
function applyKneeBend(kneeMesh, hipRot, baseKnee, bend) {
    if (!kneeMesh || !hipRot || !baseKnee) return;
    _kneeEHip.set(hipRot.x, hipRot.y, hipRot.z);
    _kneeETarget.set(hipRot.x + bend, hipRot.y, hipRot.z);
    _kneeEUser.set(baseKnee.rotX || 0, baseKnee.rotY || 0, baseKnee.rotZ || 0);
    _kneeQHip.setFromEuler(_kneeEHip);
    _kneeQTarget.setFromEuler(_kneeETarget);
    _kneeQUser.setFromEuler(_kneeEUser);
    _kneeQKnee.copy(_kneeQHip).invert().multiply(_kneeQTarget).multiply(_kneeQUser);
    kneeMesh.rotation.setFromQuaternion(_kneeQKnee);
}

// 🎨 SKIN EDITOR — pixel skin (har pixel par color kar sakte ho).
// Har part ka ek pixel grid hai: HEAD 8x8, BODY 8x10, arms/legs 4x10
// (thigh/upper = upar ki 5 rows, shin/forearm = neeche ki 5 rows).
// Skin sirf texture hai — parts ke scale/rot/pos se iska koi lena dena nahi.
const SKIN_PARTS = {
    head: { w: 8, h: 8, label: 'HEAD' },
    body: { w: 8, h: 10, label: 'BODY' },
    armL: { w: 4, h: 10, label: 'LEFT ARM' },
    armR: { w: 4, h: 10, label: 'RIGHT ARM' },
    legL: { w: 4, h: 10, label: 'LEFT LEG' },
    legR: { w: 4, h: 10, label: 'RIGHT LEG' },
    headB: { w: 8, h: 8, label: 'HEAD (BACK)' },
    bodyB: { w: 8, h: 10, label: 'BODY (BACK)' },
    armLB: { w: 4, h: 10, label: 'LEFT ARM (BACK)' },
    armRB: { w: 4, h: 10, label: 'RIGHT ARM (BACK)' },
    legLB: { w: 4, h: 10, label: 'LEFT LEG (BACK)' },
    legRB: { w: 4, h: 10, label: 'RIGHT LEG (BACK)' },
    headS: { w: 8, h: 8, label: 'HEAD (SIDE)' },
    bodyS: { w: 4, h: 10, label: 'BODY (SIDE)' },
    armLS: { w: 4, h: 10, label: 'LEFT ARM (SIDE)' },
    armRS: { w: 4, h: 10, label: 'RIGHT ARM (SIDE)' },
    legLS: { w: 4, h: 10, label: 'LEFT LEG (SIDE)' },
    legRS: { w: 4, h: 10, label: 'RIGHT LEG (SIDE)' },
};
const SKIN_FRONT_PARTS = ['head', 'body', 'armL', 'armR', 'legL', 'legR'];
const SKIN_PART_ORDER = [...SKIN_FRONT_PARTS, 'headB', 'bodyB', 'armLB', 'armRB', 'legLB', 'legRB', 'headS', 'bodyS', 'armLS', 'armRS', 'legLS', 'legRS'];
// 🎩 OUTER LAYER (Minecraft hat/jacket/sleeves/pants) — base skin ke upar
// wali doosri parat (hood, jacket). Har outer part ka size base jaisa hi
// hai (hat=head 8x8, jacket=body 8x10, sleeves=arms 4x10, pants=legs 4x10).
// Outer grid me null = transparent (wahan base dikhta hai). Code me null
// ko '~' se likhte hain (base62 me nahi hai, is liye palette se takrata nahi).
const SKIN_OUTER_TRANSPARENT = '~';
const SKIN_OUTER_FRONT_PARTS = ['hat', 'jacket', 'sleeveL', 'sleeveR', 'pantsL', 'pantsR'];
const SKIN_OUTER_PARTS = {
    hat: { w: 8, h: 8, label: 'HAT' },
    jacket: { w: 8, h: 10, label: 'JACKET' },
    sleeveL: { w: 4, h: 10, label: 'LEFT SLEEVE' },
    sleeveR: { w: 4, h: 10, label: 'RIGHT SLEEVE' },
    pantsL: { w: 4, h: 10, label: 'LEFT PANTS' },
    pantsR: { w: 4, h: 10, label: 'RIGHT PANTS' },
    hatB: { w: 8, h: 8, label: 'HAT (BACK)' },
    jacketB: { w: 8, h: 10, label: 'JACKET (BACK)' },
    sleeveLB: { w: 4, h: 10, label: 'LEFT SLEEVE (BACK)' },
    sleeveRB: { w: 4, h: 10, label: 'RIGHT SLEEVE (BACK)' },
    pantsLB: { w: 4, h: 10, label: 'LEFT PANTS (BACK)' },
    pantsRB: { w: 4, h: 10, label: 'RIGHT PANTS (BACK)' },
    hatS: { w: 8, h: 8, label: 'HAT (SIDE)' },
    jacketS: { w: 4, h: 10, label: 'JACKET (SIDE)' },
    sleeveLS: { w: 4, h: 10, label: 'LEFT SLEEVE (SIDE)' },
    sleeveRS: { w: 4, h: 10, label: 'RIGHT SLEEVE (SIDE)' },
    pantsLS: { w: 4, h: 10, label: 'LEFT PANTS (SIDE)' },
    pantsRS: { w: 4, h: 10, label: 'RIGHT PANTS (SIDE)' },
};
const SKIN_OUTER_PART_ORDER = [...SKIN_OUTER_FRONT_PARTS, 'hatB', 'jacketB', 'sleeveLB', 'sleeveRB', 'pantsLB', 'pantsRB', 'hatS', 'jacketS', 'sleeveLS', 'sleeveRS', 'pantsLS', 'pantsRS'];
// Outer parts ke dims bhi SKIN_PARTS me (taake decode/encode ek hi lookup use kare).
Object.assign(SKIN_PARTS, SKIN_OUTER_PARTS);
const SKIN_CODE_KEY = 'pointerx_skin_v1';
const SKIN_DRAFT_KEY = 'pointerx_skin_draft';
const SKIN_B64 = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
// 👇 Jimmy ki published skin ka code yahan bake hoga (uske bheje hue code se).
let DEFAULT_SKIN_CODE = 'PX1|332419402d1f4d3625593f2c6648327351387f5a3e010100ebceb0fefefe4e33008c6345ffed02996c4ba67551b37e57b37e580000007a7a7a050500e2d201030300fcc6fe5a3f2b674831745137815a3d8e6343|012332101234432123455432345665433778877379a88a9729a88a9208888880|01288210123993212349943234599543456996546bc99cb6bdc99cdbdec99cedefc99cfegcc99ccg|cccccccchhhhcccchhhhhhhhcccccccccccchhhh|cccccccchhhhcccchhhhhhhhcccccccccccchhhh|hhhhhhihhhhi888888888hc8hchhhhchhchhhhch|hhhhhihhihhh888888888ch8hhchhchhhhchhchh|cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc|ccjjjjjccjkjjjjjjkkkkjjccjkkjjcccjjkkjjccjjjkkjcjjjkkjjjccjkjccccccccccccccccccc|ccccccccllllccccllllllllccccccccccccllll|ccccccccllllccccllllllllccccccccccccllll|jjjjjijjijjj888888888888jjjjjjjjjjjjjjjj|jjjjjjijjjji888888888888jjjjjjjjjjjjjjjj|ccccccccccccccccccccccccccccccccccccccccccccccccccccccc1cccccc10|028113922493359446956c9bbc9ddc9eec9fgc9c|cccccccchhhhcccchhhhhhhhcccccccccccchhhh|cccccccchhhhcccchhhhhhhhcccccccccccchhhh|hhhhhhihhhhi888888888hc8hchhhhchhchhhhch|hhhhhhhhihhi888888888888hhhhhhhhhhhhhhhh|hhcccchhhmc22cmhcc2nn2cccnnoon2c2nop~~~2noq~~~~~oq~~~~~~~r~~~~~~|~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~|~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~|~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~|~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~|~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~|~~~~~~~~~ccccccccccccccccccccccccccccccccccccccc~c~~~~c~~~~~~~~~|~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~|~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~|~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~|~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~|~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~|~~~~~~~h~~~~~~~h~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~|~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~|~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~|~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~|~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~|~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~';

// 🎒 INVENTORY SKINS — built-in skins jo player inventory se click karke
// equip kar sakta hai. AGENT (Jimmy ki nayi skin, black suit + red tie)
// inventory ki default/pehli skin hai. Equip HAR ACCOUNT ke liye alag hai
// (per-account key me save hoti hai), is liye ek account par equip karne
// se doosre Google account par nahi lagti — usko khud equip karna hota hai.
const INVENTORY_SKINS = [
    { id: 'agent', name: 'AGENT', desc: 'Black suit, red tie', code: 'PX1|0a0606171212000000f4dca8ffffffab070ec68642|0011111011101111111101101110111101011011222222222223322233333333|22433422224554222245542222455422224554222245542222455422224544222244442222444422|2222222222222222222222222222222222222222|2222222222222222222222222222222222222222|2222222222222222222222222222222222222222|2222222222222222222222222222222222222222|0100111000111001101111011010101100101011110000110000000000000000|22222222222222222222222222222222222222222222222222222222222222222222222222222222|2266226622662266226622662266226622662266|2266226622662266226622662266226622662266|2222222222222222222222222222222222222222|2222222222222222222222222222222222222222|0011111000111000111111111110111111111101101002220000031000000013|2222222222222222222222222222222222222222|2222222222222222222222222222222222222222|2222222222222222222222222222222222222222|2222222222222222222222222222222222222222|2222222222222222222222222222222222222222' },
    { id: 'alex', name: 'ALEX', desc: 'Classic Alex skin', code: 'PX1|e58d3ff3a858eb983fdfc4a2ebd0b0efdabfffffff236224efbbb186b98480825a94966b7bb2788cbe8a94c89271ab6e2b542818381664412c7c573e724e366c462e4f4f4f6565655858586f6f6f3f3f3fde812e5c3b27d4b78f|0121021021020021202033022204544046755764555555555558855445555543|9a4333339b5445559cb55555d9cbaaacededccc9eedcede9ecdfecedffcfdfdcgghhhhgg99d9d9d9|ddddddd9ddeeaaab344455555555555545553455|ddddd9d9eeedbbaa444355555555555555545543|ijklijjkkljjjjlikjjjmnooopnnmnnoqmmqopno|ikjiljjljjljiljkjjjkonoonpnnonnoqmmqopno|0222022012220210121201102110012r012r210r210r120r12r212r022r220r0|ddddddc9ddddc9ddcc9ddede9ededededeedeeeeedececeddcecdcedfcdcdcdfhhggggghdddcd9dd|ddddd9d9ededbaaa444355555445555555545543|dddd99d9ddedaabb344455555445555545553455|scddlsssjjkijjjlllllnnnoqmmqmoomoooommmm|9999ssiilkjjkjjjslllnnnnqmmqmoommoooqmmm|02201020011210202110202211202002000203302220344502r0445520rtt344|dddddccddcccdfcccfcddcfddccdhhhgfccfd9cc|dd9999dddeedaaaa333344344434344434444443|dddd99ddeddebbbb444455555555555555555555|iiiiiiiiiiillllklllknnnoonnnqmmqooommmoo|9ddciccikllkjjkiliilnnnoonnnqmmqooommmoo' },
    { id: 'steve', name: 'STEVE', desc: 'Classic Steve', code: 'PX1|3b2416c6864200a8b53b449b|0000000000000000000000001111111111111111111111111111111111111111|22222222222222222222222222222222222222222222222222222222222222222222222222222222|1111111111111111111111111111111111111111|1111111111111111111111111111111111111111|3333333333333333333333333333333333333333|3333333333333333333333333333333333333333|0000000000000000000000001111111111111111111111111111111111111111|22222222222222222222222222222222222222222222222222222222222222222222222222222222|1111111111111111111111111111111111111111|1111111111111111111111111111111111111111|3333333333333333333333333333333333333333|3333333333333333333333333333333333333333|0000000000000000000000001111111111111111111111111111111111111111|2222222222222222222222222222222222222222|1111111111111111111111111111111111111111|1111111111111111111111111111111111111111|3333333333333333333333333333333333333333|3333333333333333333333333333333333333333' },
    { id: 'pink', name: 'PINK', desc: 'Pink hair, pink outfit', code: 'PX1|1008032514073a200bf4b8cce8769c4f2c0f6438137a4417f8cedcdea778e3b48c2a1e14e8c1a02513074f290f60253b4e1e30280a241e201ecac9c9060606140512f0a2bc3d17262a101a18090f1604152c082a2d2d2d202020131313e6e6e6420c3fec8cacfce4ecedceb4|0122231014566341666673665656686525122152010990106abaaba626cccc62|00199aaad2333acc21888338e1888888288888881e8188888128888888888888fg8888fggfhfghfh|iccjkacjhhlj388j388jm33j388jm33jm33jhhhj|j883jlhhj883j883j883j33mj883j33mj33mjlhh|nonpnofgnfgaaaac83388338qrrq8st8stuttvvu|pnongfonagfncaaaccca8q8qr3r3mtswtutsuvvt|22m2222222m5622226m5526225m5525225x55d52d242202d0d4dd0d000400000|00x000000dxdd0d0d2m2202d2emeede22e3ee2e22e3ee2e22emeede2d2x2202d02x220200dxdd0d0|jccijcakjlhhj883j883j33mj883jmmmj33mjllh|388jhhlj388j388j388jm33j388jmmmjm33jhhlj|ononfgonafgncaaa83388338qrrq8338uutsuuut|nononogfngfaaaaccccc8q8qr3r3mwmwstuutuuu|2222222022256220262552622525525225d55d52d202202d0d0dd0d000000000|88888888888888888888888888888888ppllpppp|cccccccchhhh3mm33mm3mxxm3mm3mmmmmxxmhhhh|8338lhhl83y8833883383mm383y8m8833mm3lhhl|llllllllllllaaaa3mm33mm3qrrq3mm3ssssuuuu|oppoooooaaaaccccczcc8q8qr3r3mwmwtsstuttu' },
    { id: 'hood', name: 'HOOD', desc: 'Black hood, gold trim (outer layer)', code: 'PX1|3737371e1e1e3030302d2d2d2626262b2b2b2121213838383a3a3a3d3d3d3f3f3f323232494949c09e0d9d820d000000d2a105ce8f1378540d1a1a1a5d41092222229d6d0d2424242e2e2e292929272727a474141818181d1d1d1f1f1fe7bf14a88a11c2a1152c2c2c1515151c1c1c121212171717282828232323353535414141f4e91bcda90f444444424242333333464646|0123104156789a10bcdddd8b7effffeagffffffghffffffhhffffffhiffffffi|jikjjkilmnijoipmqprojrsjtuvppvjoptwuqwtttupvxpuqpulertloypxylxuttoxjnxzupqxslxnt|AnApA4Apn4jAAe66p6AuA6unA5nAjzBjuCun4uju|pAnApA4AAj4n66eAuA6pnu6AAn5AjBzjnuCuuju4|josqnusqnylluujnttllyqtnayjoalqjaylttbbt|qsojqsunllynnjuullttntqyojyajqlatlyatbbt|D34425b40bEbE0566EEED56306D0F420Dbbb4E4D4EE0E2350DE4D2533EF12DE5|4o4jztp26ssqzlqo4qjojo4A5jtpnn4upsjnpqu2syuAuuqoqlA62pnjAuuouop6pppA5425pujn8o92|55AjnCu4Cn4C46u55unAnu4664n6pACzACnnj46z|jA554uCnC4nC5u64Anu564un6n46zCApnnCAz64j|onnljotyppupunpqussluqjntutptnnopoujzpnj|lnnoytojpuppqpnulssunjquptutonntjuopjnpz|2b55065b1b43651143DFb0bEF00006D1266D0D5b4E3DF1bF0bF0340D45b052E2|snjzunsojqpssstopnqyzupnpqzjopuotplynypy|CpCBjzp6ACjuznAA55pp4nz6npzzu5unjCuz6CCz|uC4BnnjBpjz6jzpj6zCj5jpjjjjpCznn5npBjjA4|josqnusqnylluujnttllyqtnayjoalqjaylttbbt|llnjosopuuonszptsqyujqunysqpnsnpsqqolytp|~~b435~~~2bGcFF~2~dHHd~22~~~~~~be~~~~~~ee~~~~~~eg~~~~~~g~g~~~~g~|~~k~~k~~~~~~~~~~~~r~~r~~~~v~~v~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~v~~v~~~zv~~vl~|jsoaduFFI9zo~eJ9~~vH~~~~A66z5544~~~~AuA4|a8sjF5udoz9I22e~Hv~~~~~~z66A4455~~~~4AuA|~ezt~dup~vpl~vup~vjo~dui~rdq~~rd~~~~~~~~|tze~pud~lpv~puv~ojv~iud~qdr~dr~~~~~~~~~~|~~2F2D~~~222E0E~554b5066ED5D5533EFb252D22662D560~6b446E~~~nojE~~|zzpztzppylqlzqpJzzjjzpu2nzjtjlloqosjjslpplzsjzultztjzotoquoyqnuoonyyu5uJIKe58IoI|Laaoo2Lo9l8KqonlFLLo95ssM98lvcL5~I8npzeL|oaFFoL2oK8l9lnoqoLLFss59l89M5Lcvn8I~Lezp|uljsosszqnnjylnzoqoyjstyjqjzuuu~~~~~~~~~|sjluzssojnnqznlyyoqoytsjzjqj~uuu~~~~~~~~|~~F220~~~6Fb414~EE3DDD54D3421233E55503E22D0b4662~0222E0~~~t5Dj~~|~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~|78o8~~~~~~~~~~~~~~~~~C5~nnuu4~u6~~~~456u|5oFaFLLojL2atl9aty8H0Hn~vnnnj6uj~~~~54~4|~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~|toyupnzpqsyqysnojupqoyyuptjjjloi~~~~~~~~' },
    { id: 'girl', name: 'GIRL', desc: 'Girl skin with brown hair', code: 'PX1|92756e856a639f7f78ac8982b9938c000000fecea0f4f3f44aa9e0fccea0b9938bffffff2f6c8ffdd3aa92746effd4aa786059fed3aafcbcbdfcb8b9fee7d88a9ea8899ea894acb9a0b6c2a6bdc8a5bcc7ad7a55abc2cfb2c4cdfcc1c28b9ea8c7d2d8fedbb9fee3c9fee8d3fbb8b9fbc7c8f7999a85a0af879ea89fb8c6a6b6beb5c2c9889ea895acb9fdcea0fddbb995aab591aab892756d9f7f779f7f76ac89819d7d75f9c7c7f499996a564e7860576a564d856a605d4b44|010101012020202032323232434343434556655357899875abcddcbaeffddffe|g1gfff1g101hff01i20jji2i232kkkl302mnnllii10nopni1g1noomk01lpqoli20rpornl3mstosnl|jjiukkkkjjiukkkkjjiujjiukkkkjjiukkkkjjiu|uuijkkkkuuijkkkkuuijuuijkkkkuuijkkkkuuij|oonvnnvnwwwwhxxhxyyxzzzzyzzyxvnxvbbonoot|vnoonvnnwwwwhxxhxyyxzzzzyzzyxnvxobbvtoon|01010101202020203AB23BA24BCBACB34ABCCBA332C23C322020202001010101|iDjuijDikknkknkkiijnEjuikkkFnkkkijunFujiijuFGujikkEnGEkkiEEDGnninnFnHFnIDGnFnnFJ|uuijkkkkuuijkkkkuuijuuijkkkkuuijkkkkuuij|jjiikkkkjjiikkkkjjiijjiikkkkjjiukkkkjjii|EoJonoJnwwwwhxxhxyyxzzzzyzzyxyyxvnopnopt|oJoDnJonwwwwhxxhxyyxzzzzyzzyxyyxponvtpon|0101010120202020323232324343434343434343323232322020202001010101|KKdKKdLLjuijkkkkjuijjuijkkkkjuijlonloMvN|juijkkkkjuijkkkkjuijjuijkkkkjuijkkkkjuij|iiijkkkkiiiikkkkjiiiiiijkkkkiiijkkkkiiij|JJJJwwww6hh6hxxhxyyxzzzzyzzyxyyxponvtpon|ooJJnnnnwwwwhxxhxyyxzzzzyzzyxyyxvnopnopt|~~g11g~~~O1OO1O~OPOQPOQOPRPRRPRQRaRa~~~RRaR~~~~~PR~~~~~~~S~~~~~~|~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~|~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~|~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~|~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~|~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~|~~~~~~~~~~~~~~~~~AT~~TA~~TUTjUT~1ATUUTA101UV0U10~g1~~g1~~~~~~~~~|~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~|~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~|~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~|~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~|~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~|~~~~~~~~~~~~~~~~~~~~~g1g~~WXW1011WYZX0~00XO~~~~2~~~~~~~2~~~~~~~~|~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~|~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~|~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~|~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~|~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~' },
    { id: 'original', name: 'ORIGINAL', desc: 'Plain Steve (no skin)', code: null },
];
// 🎒 INVENTORY GUNS — AR-9, VITA (sniper), Pistol, Revolver, Knife.
// slot: 1 = rifle (AR-9/VITA), 2 = pistol (Pistol/Revolver), 3 = knife.
// Equip karo to wo gun us slot ki ho jati hai (VITA → AR-9 ki jagah).
const INVENTORY_GUNS = [
    { id: 'ar9', name: 'AR-9', desc: 'Assault rifle — full-auto', slot: 1, icon: '🔫', color: '#C9A06B' },
    { id: 'vita', name: 'VITA', desc: 'Sniper — long range, semi-auto', slot: 1, icon: '🔭', color: '#C8954A' },
    { id: 'pistol', name: 'PISTOL', desc: 'Sidearm — semi-auto', slot: 2, icon: '🔫', color: '#333333' },
    { id: 'revolver', name: 'REVOLVER', desc: '6-shot revolver — semi-auto', slot: 2, icon: '🔫', color: '#5C3A21' },
    { id: 'knife', name: 'KNIFE', desc: 'Bayonet — melee (2.2m)', slot: 3, icon: '🔪', color: '#b9c9de' },
];

function defaultSkin() {
    const fill = (part, color) => Array(SKIN_PARTS[part].w * SKIN_PARTS[part].h).fill(color);
    const head = fill('head', '#c68642');
    for (let y = 0; y < 3; y++) for (let x = 0; x < 8; x++) head[y * 8 + x] = '#3b2416';
    const skin = { head, body: fill('body', '#00a8b5'), armL: fill('armL', '#c68642'), armR: fill('armR', '#c68642'), legL: fill('legL', '#3b449b'), legR: fill('legR', '#3b449b') };
    // Back shuru me front jaisa hi hota hai (purani skin jaisi), phir alag se paint hota hai.
    SKIN_FRONT_PARTS.forEach((p) => { skin[p + 'B'] = skin[p].slice(); });
    // Side shuru me plain base colour (front ka design side par nahi jata).
    skin.headS = skin.head.slice();
    skin.bodyS = fill('bodyS', '#00a8b5');
    skin.armLS = fill('armLS', '#c68642');
    skin.armRS = fill('armRS', '#c68642');
    skin.legLS = fill('legLS', '#3b449b');
    skin.legRS = fill('legRS', '#3b449b');
    // Outer layer default me khaali (transparent) — koi overlay nahi.
    SKIN_OUTER_PART_ORDER.forEach((p) => { skin[p] = Array(SKIN_PARTS[p].w * SKIN_PARTS[p].h).fill(null); });
    return skin;
}
function cloneSkin(skin) { const o = {}; [...SKIN_PART_ORDER, ...SKIN_OUTER_PART_ORDER].forEach((p) => { o[p] = (skin[p] || []).slice(); }); return o; }
function skinHasOuter(skin) {
    if (!skin) return false;
    return SKIN_OUTER_PART_ORDER.some((p) => (skin[p] || []).some((c) => c !== null && c !== undefined && c !== ''));
}
function skinColorDist(a, b) {
    const pa = parseInt(String(a).slice(1), 16), pb = parseInt(String(b).slice(1), 16);
    const dr = ((pa >> 16) & 255) - ((pb >> 16) & 255), dg = ((pa >> 8) & 255) - ((pb >> 8) & 255), db = (pa & 255) - (pb & 255);
    return dr * dr + dg * dg + db * db;
}
function encodeSkinCode(skin) {
    const palette = [];
    const idx = {};
    const parts = [];
    // Outer layer hai to 36 parts (base + outer), warna 18 parts (base hi).
    const order = skinHasOuter(skin) ? [...SKIN_PART_ORDER, ...SKIN_OUTER_PART_ORDER] : SKIN_PART_ORDER;
    order.forEach((p) => {
        let s = '';
        (skin[p] || []).forEach((c) => {
            // null/transparent outer pixel ko '~' likho (palette me nahi aata).
            if (c === null || c === undefined || c === '') { s += SKIN_OUTER_TRANSPARENT; return; }
            const col = String(c).toLowerCase();
            if (idx[col] === undefined) {
                if (palette.length >= 62) {
                    let best = 0, bestD = Infinity;
                    palette.forEach((pc, i) => { const d = skinColorDist(col, pc); if (d < bestD) { bestD = d; best = i; } });
                    idx[col] = best;
                } else { idx[col] = palette.length; palette.push(col); }
            }
            s += SKIN_B64[idx[col]];
        });
        parts.push(s);
    });
    return 'PX1|' + palette.map((c) => c.slice(1)).join('') + '|' + parts.join('|');
}
function decodeSkinCode(code) {
    try {
        const seg = String(code || '').trim().split('|');
        const isOld6 = seg.length === 2 + SKIN_FRONT_PARTS.length;
        const isOld12 = seg.length === 2 + SKIN_FRONT_PARTS.length * 2;
        const isNew = seg.length === 2 + SKIN_PART_ORDER.length;
        const isNewOuter = seg.length === 2 + SKIN_PART_ORDER.length + SKIN_OUTER_PART_ORDER.length;
        if ((!isOld6 && !isOld12 && !isNew && !isNewOuter) || seg[0] !== 'PX1') return null;
        const palHex = seg[1];
        if (palHex.length === 0 || palHex.length % 6 !== 0 || palHex.length / 6 > 62) return null;
        const palette = [];
        for (let i = 0; i < palHex.length; i += 6) palette.push('#' + palHex.slice(i, i + 6));
        const skin = {};
        const order = isNewOuter ? [...SKIN_PART_ORDER, ...SKIN_OUTER_PART_ORDER] : (isNew ? SKIN_PART_ORDER : (isOld12 ? SKIN_PART_ORDER.slice(0, 12) : SKIN_FRONT_PARTS));
        for (let k = 0; k < order.length; k++) {
            const p = order[k];
            const s = seg[2 + k];
            const def = SKIN_PARTS[p];
            if (s.length !== def.w * def.h) return null;
            const arr = [];
            for (let i = 0; i < s.length; i++) {
                // '~' = transparent outer pixel.
                if (s[i] === SKIN_OUTER_TRANSPARENT) { arr.push(null); continue; }
                const j = SKIN_B64.indexOf(s[i]);
                if (j < 0 || j >= palette.length) return null;
                arr.push(palette[j]);
            }
            skin[p] = arr;
        }
        // Purane code me jo part nahi hai, use default se bharo (back/side plain, front ka design wahan nahi jata).
        const defSkin = defaultSkin();
        [...SKIN_PART_ORDER, ...SKIN_OUTER_PART_ORDER].forEach((p) => { if (!skin[p]) skin[p] = defSkin[p].slice(); });
        // 🩹 SIDE FIX: agar kisi part ki SIDE poori ek skin-tone (beige/tan)
        // hai aur front us se alag hai, to side ko front jaisa kar do.
        // Skin banane wale sides ko skin-tone paint kar dete hain, jo
        // ghoomne par badi tan patti lagti hai. Ye purani saved skins par
        // bhi lagta hai — dobara EQUIP karne ki zaroorat nahi.
        const SKIN_TONE_FIX = { '#ebceb0': 1, '#c68642': 1, '#f4dca8': 1, '#efdabf': 1 };
        const SIDE_FRONT = { bodyS: 'body', armLS: 'armL', armRS: 'armR', legLS: 'legL', legRS: 'legR', headS: 'head', jacketS: 'jacket', sleeveLS: 'sleeveL', sleeveRS: 'sleeveR', pantsLS: 'pantsL', pantsRS: 'pantsR', hatS: 'hat' };
        Object.keys(SIDE_FRONT).forEach((side) => {
            const front = SIDE_FRONT[side];
            const sg = skin[side], fg = skin[front];
            if (!sg || !fg || !sg.length || !fg.length) return;
            const first = sg[0];
            if (first === null || first === undefined) return;
            const col = String(first).toLowerCase();
            if (!SKIN_TONE_FIX[col]) return;
            if (!sg.every((c) => String(c).toLowerCase() === col)) return;
            // Front bhi wahi solid skin-tone hai to ye design hai, chhedo mat.
            if (fg.every((c) => String(c).toLowerCase() === col)) return;
            const sw = SKIN_PARTS[side].w, fw = SKIN_PARTS[front].w, sh = SKIN_PARTS[side].h;
            const fixed = [];
            for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) fixed.push(fg[y * fw + Math.floor(x * fw / sw)]);
            skin[side] = fixed;
        });
        return skin;
    } catch (e) { return null; }
}
let currentSkin = null;
let draftSkin = null;
let skinEditorOpen = false;
let skinEditorPart = 'head';
let skinEditorSide = 'front'; // 'front', 'back' ya 'side' — grid kis taraf ka dikha raha hai
function skinGridPart() { return skinEditorSide === 'back' ? skinEditorPart + 'B' : (skinEditorSide === 'side' ? skinEditorPart + 'S' : skinEditorPart); }
function skinFrontPart(p) { const s = String(p || ''); return (s.endsWith('B') || s.endsWith('S')) ? s.slice(0, -1) : s; }
let skinEditorColor = '#ff0000';
let skinEraser = false;
try {
    const baked = (typeof DEFAULT_SKIN_CODE === 'string' && DEFAULT_SKIN_CODE) ? decodeSkinCode(DEFAULT_SKIN_CODE) : null;
    const savedRaw = localStorage.getItem(SKIN_CODE_KEY);
    currentSkin = (savedRaw ? decodeSkinCode(savedRaw) : null) || baked;
} catch (e) { currentSkin = null; }

// 🎨 SKIN HAR ACCOUNT KE LIYE ALAG — har Google account / guest naam ki
// apni skin hoti hai, sab ke pas ek hi skin nahi. Pehle skin ek hi key
// (pointerx_skin_v1) me save hoti thi, is liye jo bhi login karta tha
// usko wahi skin milti thi. Ab har account ki apni key hai:
// Google -> 'pointerx_skin_g_<uid>', guest -> 'pointerx_skin_guest_<naam>'.
let skinAccountId = '';
function skinCodeKey() { return skinAccountId ? ('pointerx_skin_' + skinAccountId) : SKIN_CODE_KEY; }
function skinDraftKey() { return skinAccountId ? ('pointerx_skin_draft_' + skinAccountId) : SKIN_DRAFT_KEY; }
function setSkinAccount(id) {
    const nid = String(id || '').trim();
    if (!nid || nid === skinAccountId) return;
    skinAccountId = nid;
    // Is account ki player ID bhi load karo.
    try { loadMyPlayerId(); updateMyIdDisplay(); } catch (e) {}
    // Is account ki XP/level bhi load karo (skin ki tarah per-account).
    try { loadXP(); updateLevelDisplay(); } catch (e) {}
    // Is account ki PFP bhi load karo.
    try { loadPFP(); } catch (e) {}
    // 🎒 Is account ki equipped guns bhi load karo (VITA/AR-9, Revolver/
    // Pistol — per-account key). Reload ke baad login par gun1Key() ab
    // sahi account key deta hai; warna init() me fallback key parhi jati
    // thi aur VITA equip hone ke bawajood AR-9 dikhti thi.
    try { loadEquippedGuns(); applyEquippedGuns(); } catch (e) {}
    // Is account ki skin load karo. Agar is account ki koi skin nahi hai
    // to purani shared key (pointerx_skin_v1) se ek dafa migrate karo
    // (pehle wali skin bach jaye), warna baked default (Alex).
    try {
        const baked = (typeof DEFAULT_SKIN_CODE === 'string' && DEFAULT_SKIN_CODE) ? decodeSkinCode(DEFAULT_SKIN_CODE) : null;
        let raw = localStorage.getItem(skinCodeKey());
        if (!raw) {
            const legacy = localStorage.getItem(SKIN_CODE_KEY);
            if (legacy) { raw = legacy; try { localStorage.setItem(skinCodeKey(), legacy); } catch (e) {} }
        }
        currentSkin = (raw ? decodeSkinCode(raw) : null) || baked;
    } catch (e) { currentSkin = null; }
    draftSkin = null;
    try { applySkinToAll(); } catch (e) {}
}

// 🆔 PLAYER ID — 5 characters (A-Z + 0-9 mix), '#' ke saath dikhti hai
// (jaise #X7K2M). Har account ki apni ID (skin/XP ki tarah per-account
// key me save), ek baar bani to wahi rehti hai — dobara login par nayi nahi.
// 🆔 Player ID — sirf NUMBERS, 6 digits (100000–999999). Har player ki alag;
// server registry check karta hai — takrao ho to 'playerIdTaken' se nayi banti hai.
function playerIdKey() { return (typeof skinAccountId !== 'undefined' && skinAccountId) ? ('pointerx_playerid_' + skinAccountId) : 'pointerx_playerid_v1'; }
// Guest ka stable browser UID — server pe alag pehchan ke liye.
// Google players ka uid Firebase se aata hai; guests ke liye ye random ID hai
// (ek dafa bani to wahi rehti hai). Is se server do guests ki ek jaisi ID
// pakad sakta hai — bina is ke guest ki key khud uski ID hoti ('id_<pid>'),
// to doosra guest usi ID se pehle wale ki entry overwrite kar deta.
function getGuestUid() {
    try {
        const k = 'pointerx_guestuid_' + (typeof skinAccountId !== 'undefined' && skinAccountId ? skinAccountId : 'v1');
        let u = '';
        try { u = localStorage.getItem(k) || ''; } catch (e) {}
        if (!/^[A-Za-z0-9]{10,}$/.test(u)) {
            u = 'g' + Math.random().toString(36).slice(2, 12) + Math.random().toString(36).slice(2, 12);
            try { localStorage.setItem(k, u); } catch (e) {}
        }
        return u;
    } catch (e) { return 'g' + Math.random().toString(36).slice(2, 12); }
}
function generatePlayerId() {
    return String(100000 + Math.floor(Math.random() * 900000));
}
function loadMyPlayerId() {
    try {
        let saved = '';
        try { saved = localStorage.getItem(playerIdKey()) || ''; } catch (e) {}
        if (!/^[0-9]{6}$/.test(saved)) {
            saved = generatePlayerId();
            try { localStorage.setItem(playerIdKey(), saved); } catch (e) {}
        }
        myPlayerId = saved;
        myPlayerIdAccount = skinAccountId;
    } catch (e) { myPlayerId = generatePlayerId(); myPlayerIdAccount = skinAccountId; }
    return myPlayerId;
}
function getMyPlayerId() {
    if (!myPlayerId || !/^[0-9]{6}$/.test(myPlayerId) || myPlayerIdAccount !== skinAccountId) loadMyPlayerId();
    return myPlayerId;
}
// Lobby player card me apni #ID dikhao.
function updateMyIdDisplay() {
    if (typeof document === 'undefined') return;
    const el = document.getElementById('lobby-my-id');
    if (el) el.textContent = '#' + getMyPlayerId();
}

// Har skin pixel = 4x4 canvas pixel — taake editor me grid lines (boxes)
// ke liye jagah ho aur pixels crisp rahen.
const SKIN_TEX_SCALE = 4;
function skinGridCanvas(grid, w, h, sx, sy, sw, sh, withGrid) {
    const c = document.createElement('canvas');
    c.width = sw * SKIN_TEX_SCALE; c.height = sh * SKIN_TEX_SCALE;
    const ctx = c.getContext('2d');
    if (withGrid) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, c.width, c.height); }
    const cell = withGrid ? SKIN_TEX_SCALE - 1 : SKIN_TEX_SCALE;
    for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) {
        const col = grid[(sy + y) * w + (sx + x)];
        // null = transparent outer pixel — bharo hi nahi, taake neeche base dikhe.
        if (col === null || col === undefined || col === '') continue;
        ctx.fillStyle = col || '#ff00ff';
        ctx.fillRect(x * SKIN_TEX_SCALE, y * SKIN_TEX_SCALE, cell, cell);
    }
    return c;
}
function drawSkinFace(ctx) {
    // Aankhein + munh hamesha rehte hain (head ke front par, grid ke upar).
    const S = SKIN_TEX_SCALE;
    ctx.fillStyle = '#ffffff'; ctx.fillRect(1 * S, 4 * S, 2 * S, 1 * S); ctx.fillRect(5 * S, 4 * S, 2 * S, 1 * S);
    ctx.fillStyle = '#3b3b9b'; ctx.fillRect(2 * S, 4 * S, 1 * S, 1 * S); ctx.fillRect(5 * S, 4 * S, 1 * S, 1 * S);
    ctx.fillStyle = '#4a2511'; ctx.fillRect(3 * S, 5 * S, 2 * S, 2 * S);
}
function skinFaceCrops(w, h, dims) {
    // cw = side face ki chaudai (grid cells me), ch = top/bottom ki unchai.
    // Sides ka apna alag grid hai, isliye yahan koi centre/edge crop nahi hota.
    const cw = Math.max(1, Math.round(w * dims.d / dims.fw));
    const ch = Math.max(1, Math.round(h * dims.d / dims.fh));
    return { cw, ch };
}
function skinFaceMaterial(canvas) {
    const t = new THREE.CanvasTexture(canvas);
    t.magFilter = THREE.NearestFilter;
    t.minFilter = THREE.NearestFilter;
    return new THREE.MeshStandardMaterial({ map: t, transparent: true });
}
// Canvas ko left-right flip karo (ek nayi canvas wapas).
// Minecraft skin ka side hissa net ki tarah bana hota hai: side wale hisse
// ka front kinara Three.js ki +x face ki UV se ulta padta hai, is liye +x
// (right) wali side ko flip karna padta hai. -x (left) wali side ki UV
// pehle se ulti hoti hai, is liye wo bina flip ke theek dikhti hai.
function flipCanvasH(canvas) {
    const c = document.createElement('canvas');
    c.width = canvas.width; c.height = canvas.height;
    const ctx = c.getContext('2d');
    ctx.translate(c.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(canvas, 0, 0);
    return c;
}
// Steve ka default face (aankhein/munh) sirf tab banao jab head ka front
// waqai default Steve ho. Alex jaisi skin ka apna face grid me hi hota hai,
// us par Steve ki aankhein lagana face bigaad deta hai.
function isDefaultSteveHead(sub) {
    if (!sub || sub.length !== 64) return false;
    const def = defaultSkin().head;
    for (let i = 0; i < 64; i++) {
        if (String(sub[i]).toLowerCase() !== String(def[i]).toLowerCase()) return false;
    }
    return true;
}
// Baalon ka puff (outer layer) — hata diya gaya (Jimmy: 'out layer hata do ab').
function skinMeshMaterials(sub, backSub, sideSub, w, h, dims, isHead, withGrid) {
    const { cw, ch } = skinFaceCrops(w, h, dims);
    const front = skinGridCanvas(sub, w, h, 0, 0, w, h, withGrid);
    if (isHead && isDefaultSteveHead(sub)) drawSkinFace(front.getContext('2d'));
    const back = skinGridCanvas(backSub || sub, w, h, 0, 0, w, h, withGrid);
    const sideC = skinGridCanvas(sideSub || sub, cw, h, 0, 0, cw, h, withGrid);
    const right = flipCanvasH(sideC);
    const left = sideC;
    // Head ke top/bottom par face nahi hona chahiye — front grid me face hai.
    // Top/bottom par backside wala orange (baal) lagao.
    const topGrid = isHead ? (backSub || sub) : sub;
    const top = skinGridCanvas(topGrid, w, h, 0, 0, w, ch, withGrid);
    const bottom = skinGridCanvas(topGrid, w, h, 0, h - ch, w, ch, withGrid);
    // BoxGeometry order: +x, -x, +y, -y, +z, -z
    return [skinFaceMaterial(right), skinFaceMaterial(left), skinFaceMaterial(top), skinFaceMaterial(bottom), skinFaceMaterial(front), skinFaceMaterial(back)];
}
function applySkinToCharacter(steveObj, skin, withGrid) {
    if (!steveObj || !skin) return;
    const list = [
        { mesh: steveObj.head, part: 'head', backPart: 'headB', sidePart: 'headS', grid: skin.head, w: 8, h: 8, dims: { fw: 0.5, fh: 0.5, d: 0.5 }, head: true },
        { mesh: steveObj.body, part: 'body', backPart: 'bodyB', sidePart: 'bodyS', grid: skin.body, w: 8, h: 10, dims: { fw: 0.5, fh: 0.75, d: 0.25 } },
        { mesh: steveObj.leftArmUpper, part: 'armL', backPart: 'armLB', sidePart: 'armLS', grid: skin.armL, w: 4, h: 10, y0: 0, y1: 5, dims: { fw: 0.25, fh: 0.375, d: 0.25 } },
        { mesh: steveObj.leftArmLower, part: 'armL', backPart: 'armLB', sidePart: 'armLS', grid: skin.armL, w: 4, h: 10, y0: 5, y1: 10, dims: { fw: 0.25, fh: 0.375, d: 0.25 } },
        { mesh: steveObj.rightArmUpper, part: 'armR', backPart: 'armRB', sidePart: 'armRS', grid: skin.armR, w: 4, h: 10, y0: 0, y1: 5, dims: { fw: 0.25, fh: 0.375, d: 0.25 } },
        { mesh: steveObj.rightArmLower, part: 'armR', backPart: 'armRB', sidePart: 'armRS', grid: skin.armR, w: 4, h: 10, y0: 5, y1: 10, dims: { fw: 0.25, fh: 0.375, d: 0.25 } },
        { mesh: steveObj.leftThigh, part: 'legL', backPart: 'legLB', sidePart: 'legLS', grid: skin.legL, w: 4, h: 10, y0: 0, y1: 5, dims: { fw: 0.25, fh: 0.375, d: 0.25 } },
        { mesh: steveObj.leftShin, part: 'legL', backPart: 'legLB', sidePart: 'legLS', grid: skin.legL, w: 4, h: 10, y0: 5, y1: 10, dims: { fw: 0.25, fh: 0.375, d: 0.25 } },
        { mesh: steveObj.rightThigh, part: 'legR', backPart: 'legRB', sidePart: 'legRS', grid: skin.legR, w: 4, h: 10, y0: 0, y1: 5, dims: { fw: 0.25, fh: 0.375, d: 0.25 } },
        { mesh: steveObj.rightShin, part: 'legR', backPart: 'legRB', sidePart: 'legRS', grid: skin.legR, w: 4, h: 10, y0: 5, y1: 10, dims: { fw: 0.25, fh: 0.375, d: 0.25 } },
    ];
    list.forEach((m) => {
        if (!m.mesh || !m.grid) return;
        if (!m.mesh.userData._origMat) m.mesh.userData._origMat = m.mesh.material;
        const sub = (m.y0 !== undefined) ? m.grid.slice(m.y0 * m.w, m.y1 * m.w) : m.grid;
        const sh = (m.y1 !== undefined) ? (m.y1 - m.y0) : m.h;
        const crops = skinFaceCrops(m.w, sh, m.dims);
        // BAAZU (arms): back face front jaisa hi (sleeve) — gun pakadte
        // waqt elbow twist (~160°) se back face saamne aa jata hai, aur
        // back grid skin-tone (tan) hai to haath par tan patti lagti hai.
        // Front jaisa back lagao taake baazu chaaron taraf uniform sleeve lage.
        const isArm = m.part === 'armL' || m.part === 'armR';
        const backGrid = isArm ? m.grid : (skin[m.backPart] || m.grid);
        const backSub = (m.y0 !== undefined) ? backGrid.slice(m.y0 * m.w, m.y1 * m.w) : backGrid;
        const sideGrid = skin[m.sidePart] || m.grid;
        const sideSub = (m.y0 !== undefined) ? sideGrid.slice(m.y0 * crops.cw, m.y1 * crops.cw) : sideGrid;
        m.mesh.userData._skinMap = { part: m.part, backPart: m.backPart, sidePart: m.sidePart, w: m.w, h: sh, y0: (m.y0 || 0), cw: crops.cw, ch: crops.ch };
        m.mesh.material = skinMeshMaterials(sub, backSub, sideSub, m.w, sh, m.dims, !!m.head, !!withGrid);
        if (Array.isArray(m.mesh.material)) m.mesh.material.forEach((mm) => { mm.needsUpdate = true; });
    });
    // 🎩 OUTER LAYER — har base part ke upar wala overlay box. Outer grid
    // me null (transparent) hai to wahan base dikhta hai. Poora part khaali
    // hai to outer mesh chhupao.
    const outerList = [
        { mesh: steveObj.headOuter, part: 'hat', backPart: 'hatB', sidePart: 'hatS', grid: skin.hat, w: 8, h: 8, dims: { fw: 0.5, fh: 0.5, d: 0.5 }, head: true },
        { mesh: steveObj.bodyOuter, part: 'jacket', backPart: 'jacketB', sidePart: 'jacketS', grid: skin.jacket, w: 8, h: 10, dims: { fw: 0.5, fh: 0.75, d: 0.25 } },
        { mesh: steveObj.leftArmUpperOuter, part: 'sleeveL', backPart: 'sleeveLB', sidePart: 'sleeveLS', grid: skin.sleeveL, w: 4, h: 10, y0: 0, y1: 5, dims: { fw: 0.25, fh: 0.375, d: 0.25 } },
        { mesh: steveObj.leftArmLowerOuter, part: 'sleeveL', backPart: 'sleeveLB', sidePart: 'sleeveLS', grid: skin.sleeveL, w: 4, h: 10, y0: 5, y1: 10, dims: { fw: 0.25, fh: 0.375, d: 0.25 } },
        { mesh: steveObj.rightArmUpperOuter, part: 'sleeveR', backPart: 'sleeveRB', sidePart: 'sleeveRS', grid: skin.sleeveR, w: 4, h: 10, y0: 0, y1: 5, dims: { fw: 0.25, fh: 0.375, d: 0.25 } },
        { mesh: steveObj.rightArmLowerOuter, part: 'sleeveR', backPart: 'sleeveRB', sidePart: 'sleeveRS', grid: skin.sleeveR, w: 4, h: 10, y0: 5, y1: 10, dims: { fw: 0.25, fh: 0.375, d: 0.25 } },
        { mesh: steveObj.leftThighOuter, part: 'pantsL', backPart: 'pantsLB', sidePart: 'pantsLS', grid: skin.pantsL, w: 4, h: 10, y0: 0, y1: 5, dims: { fw: 0.25, fh: 0.375, d: 0.25 } },
        { mesh: steveObj.leftShinOuter, part: 'pantsL', backPart: 'pantsLB', sidePart: 'pantsLS', grid: skin.pantsL, w: 4, h: 10, y0: 5, y1: 10, dims: { fw: 0.25, fh: 0.375, d: 0.25 } },
        { mesh: steveObj.rightThighOuter, part: 'pantsR', backPart: 'pantsRB', sidePart: 'pantsRS', grid: skin.pantsR, w: 4, h: 10, y0: 0, y1: 5, dims: { fw: 0.25, fh: 0.375, d: 0.25 } },
        { mesh: steveObj.rightShinOuter, part: 'pantsR', backPart: 'pantsRB', sidePart: 'pantsRS', grid: skin.pantsR, w: 4, h: 10, y0: 5, y1: 10, dims: { fw: 0.25, fh: 0.375, d: 0.25 } },
    ];
    outerList.forEach((m) => {
        if (!m.mesh) return;
        const hasOuter = (g) => Array.isArray(g) && g.some((c) => c !== null && c !== undefined && c !== '');
        // Is outer part (front/back/side) me kuch hai ya sab transparent?
        const anyOuter = hasOuter(m.grid) || hasOuter(skin[m.backPart]) || hasOuter(skin[m.sidePart]);
        if (!m.grid || !anyOuter) { m.mesh.visible = false; return; }
        const sub = (m.y0 !== undefined) ? m.grid.slice(m.y0 * m.w, m.y1 * m.w) : m.grid;
        const sh = (m.y1 !== undefined) ? (m.y1 - m.y0) : m.h;
        const crops = skinFaceCrops(m.w, sh, m.dims);
        // Sleeves bhi baazu hain — back front jaisa (elbow twist se tan na dikhe).
        const isSleeve = m.part === 'sleeveL' || m.part === 'sleeveR';
        const backGrid = isSleeve ? m.grid : (skin[m.backPart] || m.grid);
        const backSub = (m.y0 !== undefined) ? backGrid.slice(m.y0 * m.w, m.y1 * m.w) : backGrid;
        const sideGrid = skin[m.sidePart] || m.grid;
        const sideSub = (m.y0 !== undefined) ? sideGrid.slice(m.y0 * crops.cw, m.y1 * crops.cw) : sideGrid;
        m.mesh.material = skinMeshMaterials(sub, backSub, sideSub, m.w, sh, m.dims, !!m.head, false);
        if (Array.isArray(m.mesh.material)) m.mesh.material.forEach((mm) => { mm.needsUpdate = true; });
        m.mesh.visible = true;
    });
}
function restoreSkinToCharacter(steveObj) {
    if (!steveObj) return;
    [steveObj.head, steveObj.body, steveObj.leftArmUpper, steveObj.leftArmLower, steveObj.rightArmUpper, steveObj.rightArmLower, steveObj.leftThigh, steveObj.leftShin, steveObj.rightThigh, steveObj.rightShin].forEach((mesh) => {
        if (mesh && mesh.userData._origMat) {
            mesh.material = mesh.userData._origMat;
            delete mesh.userData._skinMap;
            const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            mats.forEach((mm) => { if (mm) mm.needsUpdate = true; });
        }
    });
    // Outer layer hatao (ORIGINAL / no skin).
    [steveObj.headOuter, steveObj.bodyOuter, steveObj.leftArmUpperOuter, steveObj.leftArmLowerOuter, steveObj.rightArmUpperOuter, steveObj.rightArmLowerOuter, steveObj.leftThighOuter, steveObj.leftShinOuter, steveObj.rightThighOuter, steveObj.rightShinOuter].forEach((mesh) => {
        if (mesh) mesh.visible = false;
    });
}
function applySkinToAll() {
    if (typeof lobbySteveParts !== 'undefined' && lobbySteveParts) {
        if (currentSkin) applySkinToCharacter(lobbySteveParts, currentSkin);
        else restoreSkinToCharacter(lobbySteveParts);
    }
    if (typeof otherPlayers !== 'undefined' && otherPlayers) {
        Object.values(otherPlayers).forEach((p) => {
            // Har player ki APNI skin — apni (currentSkin) nahi. p.skin
            // undefined hai to is player ki skin kabhi aayi nahi (purana
            // server/client), usko chhedo mat (purana behaviour).
            if (p && p.parts && p.skin !== undefined) {
                if (p.skin) applySkinToCharacter(p.parts, p.skin);
                else restoreSkinToCharacter(p.parts);
            }
        });
    }
}

// 🎨 Apni skin server ko bhejo, taake doosre players ko tumhari skin
// dikhe (aur tumko unki). Join par aur jab bhi skin badle, call karo.
// NOTE: socket.connected check HATA diya — socket.io disconnect par
// emit ko buffer karke connect hote hi bhej deta hai. Pehle ye check
// skin ko rok deta tha: EXIT ke baad socket disconnect hota hai, aur
// PLAY par connect() async hota hai, to equip/join par skin kabhi
// server tak pahunchti hi nahi thi (game me show nahi hoti thi).
function sendMySkinToServer() {
    try {
        if (!socket || typeof socket.emit !== 'function') return;
        const code = currentSkin ? encodeSkinCode(currentSkin) : '';
        socket.emit('setPlayerSkin', code);
    } catch (e) {}
}

// 🌍 W.W.P — apni profile (naam, #ID, PFP, Google email) server ko bhejo,
// taake admin ke W.W.P panel me tum dikho. Server list sab ko bhejta hai.
function myProfilePfp() {
    try { if (currentPFP) return currentPFP; } catch (e) {}
    try { if (currentGooglePhotoURL) return currentGooglePhotoURL; } catch (e) {}
    return '';
}
function myProfileName() {
    try { const n = currentLobbyName(); if (n) return n; } catch (e) {}
    try { if (typeof playerName !== 'undefined' && playerName) return playerName; } catch (e) {}
    return 'Player';
}

// 📍 LOCATION — game khulte hi Allow/Decline poochho (ek dafa per account).
// Allow = browser geolocation + city/country (Nominatim reverse geocode)
// server ko jati hai, admin W.W.P popup me dekhta hai. Coordinates KABHI
// save nahi hote — sirf city/region/country. Decline = kuch nahi bhejte.
let myLocation = null; // {city, region, country} ya null
function locationChoiceKey() { return 'pointerx_location_choice_' + (typeof skinAccountId !== 'undefined' && skinAccountId ? skinAccountId : 'guest'); }
function locationDataKey() { return 'pointerx_location_' + (typeof skinAccountId !== 'undefined' && skinAccountId ? skinAccountId : 'guest'); }
function locToast(msg) { try { if (typeof lobbyToast === 'function') lobbyToast(msg); else if (typeof showGameNotification === 'function') showGameNotification(msg); } catch (e) {} }
function loadMyLocation() {
    try {
        const raw = localStorage.getItem(locationDataKey());
        if (raw) { const l = JSON.parse(raw); if (l && (l.city || l.country)) myLocation = { city: String(l.city || '').substring(0, 60), region: String(l.region || '').substring(0, 60), country: String(l.country || '').substring(0, 60) }; }
    } catch (e) {}
    return myLocation;
}
function saveMyLocation(loc) {
    if (!loc || (!loc.city && !loc.country)) return;
    myLocation = { city: String(loc.city || '').substring(0, 60), region: String(loc.region || '').substring(0, 60), country: String(loc.country || '').substring(0, 60) };
    try { localStorage.setItem(locationDataKey(), JSON.stringify(myLocation)); } catch (e) {}
    try { updateMyLocationLine(); } catch (e) {} // 📍 Lobby card me bhi dikhao.
    try { sendMyProfileToServer(); } catch (e) {} // server ko foran bhejo
}
function locationText(loc) {
    if (!loc) return '';
    return [loc.city, loc.region, loc.country].filter((x) => x).join(', ');
}
function fetchIpLocation() {
    // 🌐 IP se city/country — jab browser geolocation na chale (jaise
    // http://192.168.x.x:3000 par, jahan browser location block karta hai).
    if (typeof fetch !== 'function') { locToast('📍 Location not found — check your internet.'); return Promise.resolve(false); }
    return fetch('https://ipapi.co/json/')
        .then((r) => r.json())
        .then((d) => {
            const city = (d && d.city) || '';
            const region = (d && d.region) || '';
            const country = (d && d.country_name) || '';
            if (city || country) { saveMyLocation({ city, region, country }); locToast('📍 Location saved: ' + locationText(myLocation)); return true; }
            locToast('📍 Location not found — will try again on next login.');
            return false;
        })
        .catch(() => { locToast('📍 Location not found — check your internet, will try again on next login.'); return false; });
}
function fetchMyLocation() {
    // Browser geolocation (user ki permission) -> city/country (Nominatim).
    // Na chale (LAN IP http, browser block, GPS off) to IP se lo — Allow
    // dabane ke baad bhi khali na rahe. Decline kabhi khud se set nahi hota.
    if (typeof navigator === 'undefined' || !navigator.geolocation) { return fetchIpLocation(); }
    try {
        navigator.geolocation.getCurrentPosition((pos) => {
            const lat = pos && pos.coords ? pos.coords.latitude : null;
            const lon = pos && pos.coords ? pos.coords.longitude : null;
            if (lat == null || lon == null) { fetchIpLocation(); return; }
            fetch('https://nominatim.openstreetmap.org/reverse?format=json&lat=' + lat + '&lon=' + lon + '&zoom=10&addressdetails=1')
                .then((r) => r.json())
                .then((d) => {
                    const a = (d && d.address) || {};
                    const city = a.city || a.town || a.village || a.municipality || a.county || '';
                    const region = a.state || '';
                    const country = a.country || '';
                    if (city || country) { saveMyLocation({ city, region, country }); locToast('📍 Location saved: ' + locationText(myLocation)); }
                    else fetchIpLocation();
                })
                .catch(() => { fetchIpLocation(); });
        }, () => { fetchIpLocation(); }, { timeout: 10000, maximumAge: 600000 });
    } catch (e) { return fetchIpLocation(); }
}
// 📍 Apni location lobby card me dikhao — player khud dekh sake ke save hui ya nahi.
function updateMyLocationLine() {
    try {
        const el = document.getElementById('my-location-line');
        if (!el) return;
        if (myLocation && (myLocation.city || myLocation.country)) el.textContent = '📍 ' + locationText(myLocation);
        else {
            let choice = null;
            try { choice = localStorage.getItem(locationChoiceKey()); } catch (e) {}
            el.textContent = choice === 'allow' ? '📍 Getting your location...' : '📍 Location: not allowed';
        }
    } catch (e) {}
}
function maybeAskLocation() {
    if (typeof document === 'undefined') return;
    try { loadMyLocation(); } catch (e) {}
    try { updateMyLocationLine(); } catch (e) {}
    let choice = null;
    try { choice = localStorage.getItem(locationChoiceKey()); } catch (e) {}
    if (choice === 'allow') { if (!myLocation) fetchMyLocation(); return; } // pehle allow kiya, location abhi nahi — dobara lo.
    if (choice === 'decline') return;
    if (document.getElementById('location-prompt-modal')) return;
    const modal = document.createElement('div');
    modal.id = 'location-prompt-modal';
    modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.72);z-index:1000001;display:flex;align-items:center;justify-content:center;font-family:monospace;';
    modal.innerHTML = `
        <div style="width:min(420px,94vw);background:#0a1a4a;border:2px solid #ffd700;border-radius:12px;padding:18px;color:#fff;">
            <div style="font-size:16px;font-weight:900;color:#ffd700;">📍 SHARE YOUR LOCATION?</div>
            <div style="display:flex;gap:8px;margin-top:16px;">
                <button id="location-allow-btn" style="flex:1;padding:12px;font-size:14px;font-weight:900;background:#00ff88;color:#111;border:none;border-radius:8px;cursor:pointer;">✅ ALLOW</button>
                <button id="location-decline-btn" style="flex:1;padding:12px;font-size:14px;font-weight:900;background:#ff4444;color:#fff;border:none;border-radius:8px;cursor:pointer;">❌ DECLINE</button>
            </div>
        </div>`;
    document.body.appendChild(modal);
    const allowBtn = document.getElementById('location-allow-btn');
    if (allowBtn) allowBtn.addEventListener('click', () => {
        try { localStorage.setItem(locationChoiceKey(), 'allow'); } catch (e) {}
        try { modal.remove(); } catch (e) {}
        fetchMyLocation();
    });
    const declineBtn = document.getElementById('location-decline-btn');
    if (declineBtn) declineBtn.addEventListener('click', () => {
        try { localStorage.setItem(locationChoiceKey(), 'decline'); } catch (e) {}
        try { modal.remove(); } catch (e) {}
    });
}

function sendMyProfileToServer() {
    if (!socket || typeof socket.emit !== 'function') return;
    try {
        socket.emit('setPlayerProfile', {
            id: getMyPlayerId(),
            name: myProfileName(),
            pfp: myProfilePfp(),
            email: (typeof currentGoogleEmail !== 'undefined' ? currentGoogleEmail : ''),
            isGoogle: !!(typeof currentGoogleEmail !== 'undefined' && currentGoogleEmail),
            uid: (typeof currentGoogleUid !== 'undefined' && currentGoogleUid ? currentGoogleUid : getGuestUid()),
            loc: (typeof myLocation !== 'undefined' && myLocation ? myLocation : null) // 📍 Location (city/country) — Allow ki ho to server ko jati hai.
        });
    } catch (e) {}
}
// 🌍 W.W.P PERMANENT backup (admin ke browser me) — server ki players.json
// gum ho jaye (jaise Render redeploy) to bhi admin ko list dikhe. Server
// list aate hi merge hoti hai (key se: Google uid, warna #ID).
let wwpPermanent = {}; // key -> player
function loadWWPPermanent() {
    try {
        const raw = localStorage.getItem('pointerx_wwp_permanent');
        if (raw) { const parsed = JSON.parse(raw); if (parsed && typeof parsed === 'object') wwpPermanent = parsed; }
    } catch (e) { wwpPermanent = {}; }
}
function saveWWPPermanent() {
    try { localStorage.setItem('pointerx_wwp_permanent', JSON.stringify(wwpPermanent)); } catch (e) {}
}
function mergeWWPList(list) {
    try { loadWWPPermanent(); } catch (e) {}
    const seen = {};
    (Array.isArray(list) ? list : []).forEach((p) => {
        if (!p) return;
        const k = String(p.key || ('id_' + (p.playerId || '')));
        if (!k || k === 'id_') return;
        // 👑 Status (banned/disabled) bhi merge karo — warna popup ka button
        // kabhi UNBAN/ENABLE nahi banta. Purana server status na bheje to
        // backup wala status rehne do (active se overwrite mat karo).
        const prev = wwpPermanent[k] || {};
        wwpPermanent[k] = { key: k, name: p.name || 'Player', playerId: p.playerId || '??????', pfp: p.pfp || '', email: p.email || '', isGoogle: !!p.isGoogle, online: !!p.online, lastSeen: p.lastSeen || Date.now(), status: (p.status ? String(p.status) : (prev.status || 'active')), loc: (p.loc || prev.loc || null) }; // 📍 Location bachao (admin backup me).
        seen[k] = true;
    });
    // Jo backup me hai lekin server list me nahi — offline dikhao.
    Object.keys(wwpPermanent).forEach((k) => { if (!seen[k]) wwpPermanent[k].online = false; });
    try { saveWWPPermanent(); } catch (e) {}
    wwpPlayers = Object.values(wwpPermanent);
}
function refreshWWPFromBackup() {
    try {
        loadWWPPermanent();
        if ((!wwpPlayers || !wwpPlayers.length) && wwpPermanent && Object.keys(wwpPermanent).length) {
            wwpPlayers = Object.values(wwpPermanent);
        }
    } catch (e) {}
}
// HTML me naam/ID likhte waqt < > & se bacho (kisi ka naam code na ban jaye).
function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
// 🌍 W.W.P list render karo — search se filter (naam ya #ID).
function renderWWPList() {
    if (typeof document === 'undefined') return;
    const listEl = document.getElementById('wwp-list');
    const countEl = document.getElementById('wwp-count');
    if (!listEl) return;
    // LIVE/OFFLINE — lobby me socket disconnect ho to list purani ho sakti hai.
    const stEl = document.getElementById('wwp-status');
    if (stEl) {
        const on = !!(typeof socket !== 'undefined' && socket && socket.connected);
        stEl.textContent = on ? '● LIVE' : '○ OFFLINE';
        stEl.style.color = on ? '#00ff88' : '#ff5555';
    }
    const q = String(wwpSearchText || '').trim().toLowerCase();
    const rows = (wwpPlayers || []).filter((p) => {
        if (!q) return true;
        const nm = String(p.name || '').toLowerCase();
        const pid = String(p.playerId || '').toLowerCase();
        return nm.indexOf(q) !== -1 || pid.indexOf(q) !== -1 || ('#' + pid).indexOf(q) !== -1;
    });
    // PERMANENT list — online pehle, phir naam se (offline neeche).
    rows.sort((a, b) => ((b.online ? 1 : 0) - (a.online ? 1 : 0)) || String(a.name || '').localeCompare(String(b.name || '')));
    if (countEl) countEl.textContent = String((wwpPlayers || []).length);
    if (!rows.length) {
        listEl.innerHTML = '<div style="color:#888;font-size:12px;text-align:center;padding:14px 6px;">' + (q ? 'No player found.' : 'No players registered yet.') + '</div>';
        return;
    }
    listEl.innerHTML = rows.map((p) => {
        const nm = String(p.name || 'Player');
        const pid = String(p.playerId || '??????');
        // Gmail ID NAHI dikhani (Jimmy) — sirf Google ya Guest.
        const prof = p.isGoogle ? 'Google' : 'Guest';
        const pfp = String(p.pfp || '');
        // Online = hara dot, offline = grey dot (list se naam kabhi nahi jata).
        const dot = p.online
            ? '<span style="color:#00ff88;" title="Online">●</span> '
            : '<span style="color:#666;" title="Offline">○</span> ';
        // 👑 Status badge — admin ko dikhe kaun banned/disabled hai.
        const st = String(p.status || 'active');
        const badge = st === 'banned'
            ? ' <span style="color:#ff4444;font-size:10px;font-weight:900;background:#ff444422;border:1px solid #ff4444;border-radius:4px;padding:1px 5px;">🚫 BANNED</span>'
            : st === 'disabled'
            ? ' <span style="color:#ffaa00;font-size:10px;font-weight:900;background:#ffaa0022;border:1px solid #ffaa00;border-radius:4px;padding:1px 5px;">⛔ DISABLED</span>'
            : '';
        const img = pfp
            ? '<img src="' + escapeHtml(pfp) + '" style="width:36px;height:36px;border-radius:50%;object-fit:cover;flex-shrink:0;' + (p.online ? '' : 'filter:grayscale(1);opacity:0.7;') + '" alt="">'
            : '<div style="width:36px;height:36px;border-radius:50%;background:#334155;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:16px;flex-shrink:0;' + (p.online ? '' : 'opacity:0.6;') + '">' + escapeHtml(nm.charAt(0).toUpperCase()) + '</div>';
        return '<div class="wwp-row" data-key="' + escapeHtml(String(p.key || '')) + '" style="display:flex;gap:8px;align-items:center;background:rgba(255,255,255,0.05);border-radius:8px;padding:7px 8px;margin-top:6px;cursor:pointer;">'
            + img
            + '<div style="min-width:0;flex:1;">'
            + '<div style="color:#fff;font-size:13px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + dot + escapeHtml(nm) + ' <span style="color:#ffd700;">#' + escapeHtml(pid) + '</span>' + badge + '</div>'
            + '<div style="color:#aaa;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + escapeHtml(prof) + '</div>'
            + '</div>'
            + '<button class="wwp-remove-btn" data-key="' + escapeHtml(String(p.key || '')) + '" data-name="' + escapeHtml(nm) + '" data-pid="' + escapeHtml(pid) + '" title="Remove from W.W.P" style="background:#ff444422;border:1px solid #ff4444;border-radius:6px;color:#ff6666;font-size:13px;cursor:pointer;padding:3px 7px;flex-shrink:0;">🗑️</button></div>';
    }).join('');
    // 👑 Row click — player ki profile + admin options (Ban/Disable/Gift).
    try {
        listEl.querySelectorAll('.wwp-row').forEach((row) => {
            row.addEventListener('click', () => {
                const key = row.dataset ? row.dataset.key : '';
                const p = (wwpPlayers || []).find((x) => String(x.key || '') === String(key || ''));
                if (p) openWWPPlayerPopup(p);
            });
        });
        // 🗑️ Remove button — row click (popup) na khole, confirm khole.
        listEl.querySelectorAll('.wwp-remove-btn').forEach((b) => {
            b.addEventListener('click', (e) => {
                try { if (e && typeof e.stopPropagation === 'function') e.stopPropagation(); } catch (e2) {}
                openWWPRemoveConfirm({ key: b.dataset.key, name: b.dataset.name, playerId: b.dataset.pid });
            });
        });
    } catch (e) {}
}

// 🗑️ W.W.P se player nikalo — confirm popup (friend-remove jaisa).
// Nikala hua player dobara login kare to wapas aa jayega, tab tak list se gayab.
function openWWPRemoveConfirm(p) {
    try {
        closeWWPRemoveConfirm();
        const overlay = document.getElementById('name-overlay');
        if (!overlay || !p || !p.key) return;
        pendingWWPRemove = { key: String(p.key), name: String(p.name || 'Player'), playerId: String(p.playerId || '??????') };
        const pop = document.createElement('div');
        pop.id = 'wwp-remove-confirm';
        pop.style.cssText = 'position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,0.6);z-index:30;';
        pop.innerHTML = `
            <div style="background:#0a1740;border:1px solid #444;border-radius:12px;padding:18px;width:300px;max-width:86vw;color:white;font-family:monospace;text-align:center;box-shadow:0 10px 40px rgba(0,0,0,0.6);">
                <div style="font-size:15px;font-weight:900;">🗑️ Remove from W.W.P?</div>
                <div style="font-size:13px;color:#ccc;margin-top:10px;line-height:1.6;">Remove <b style="color:#fff;">${escapeHtml(pendingWWPRemove.name)}</b> <span style="color:#ffd700;">#${escapeHtml(pendingWWPRemove.playerId)}</span> from W.W.P? They will come back when they log in again.</div>
                <div style="display:flex;gap:8px;margin-top:16px;">
                    <button id="wwp-remove-yes-btn" style="flex:1;padding:10px;font-size:13px;font-weight:900;background:#ff4444;color:#fff;border:none;border-radius:6px;cursor:pointer;">✅ Yes, remove</button>
                    <button id="wwp-remove-no-btn" style="flex:1;padding:10px;font-size:13px;font-weight:900;background:#334155;color:#fff;border:none;border-radius:6px;cursor:pointer;">Cancel</button>
                </div>
            </div>
        `;
        overlay.appendChild(pop);
        pop.addEventListener('click', (e) => { if (e.target === pop) closeWWPRemoveConfirm(); });
        document.getElementById('wwp-remove-yes-btn').addEventListener('click', confirmWWPRemove);
        document.getElementById('wwp-remove-no-btn').addEventListener('click', closeWWPRemoveConfirm);
    } catch (e) {}
}
function closeWWPRemoveConfirm() {
    try {
        const pop = document.getElementById('wwp-remove-confirm');
        if (pop) pop.remove();
        pendingWWPRemove = null;
    } catch (e) {}
}
function confirmWWPRemove() {
    try {
        if (!pendingWWPRemove || !pendingWWPRemove.key) { closeWWPRemoveConfirm(); return; }
        const k = pendingWWPRemove.key;
        // ⚡ Turant list se hatao — server ka jawab aane ka wait na karo.
        // Poori profile save rakho, taake agar server mana kare to player wapas la sakein.
        const full = (wwpPlayers || []).find((x) => x && String(x.key || '') === String(k));
        if (full) pendingWWPRemove.profile = full;
        wwpPlayers = (wwpPlayers || []).filter((x) => x && String(x.key || '') !== String(k));
        // 📦 Apne browser ke backup se bhi hatao — warna agla playersList
        // broadcast (mergeWWPList) use offline dikha kar wapas le aata.
        try { if (typeof wwpPermanent !== 'undefined' && wwpPermanent) { delete wwpPermanent[k]; saveWWPPermanent(); } } catch (e) {}
        try { renderWWPList(); } catch (e) {}
        try { socket.emit('adminRemovePlayer', { key: k }); } catch (e) {}
        // Popup band karo — pendingWWPRemove tab tak rakho jab tak server ka jawab na aaye.
        const pop = document.getElementById('wwp-remove-confirm');
        if (pop) pop.remove();
    } catch (e) {}
}

// 👑 W.W.P PLAYER POPUP — kisi player ki profile par click karo to
// admin options khulen: Ban / Disable-Enable / Send Diamonds / Send Coins
// / Send Skins / Send Characters. Sirf admin (technowarrior924@gmail.com).
function wwpSkinOptionsHtml() {
    let opts = INVENTORY_SKINS.map((s) => '<option value="' + escapeHtml(s.id) + '">' + escapeHtml(s.name) + ' — ' + escapeHtml(s.desc) + '</option>').join('');
    try {
        const myCode = localStorage.getItem(skinCodeKey());
        if (myCode) opts += '<option value="__myskin__">MY SKIN (custom — mine)</option>';
    } catch (e) {}
    return opts;
}
function openWWPPlayerPopup(p) {
    if (!isModEmail()) return; // sirf admin — dusre ko popup nahi.
    if (typeof document === 'undefined' || !p) return;
    wwpPopupKey = String(p.key || '');
    let modal = document.getElementById('wwp-player-popup');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'wwp-player-popup';
        modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.72);z-index:1000000;display:flex;align-items:center;justify-content:center;font-family:monospace;';
        modal.innerHTML = `
            <div style="width:min(420px,94vw);max-height:88vh;overflow-y:auto;background:#0a1a4a;border:2px solid #00d2ff;border-radius:12px;padding:16px;color:#fff;">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                    <div style="font-size:15px;font-weight:900;color:#00d2ff;">👤 PLAYER OPTIONS</div>
                    <button id="wwp-popup-close" type="button" style="background:#222;color:#fff;border:1px solid #444;width:28px;height:28px;border-radius:4px;font-weight:bold;cursor:pointer;">✕</button>
                </div>
                <div id="wwp-popup-body" style="margin-top:12px;"></div>
            </div>`;
        document.body.appendChild(modal);
        // ❌ Close + saare buttons — event delegation (modal par ek hi listener).
        // Backdrop click ho, ✕ ho, Ban/Disable/Send ho — sab yahin se chalta hai.
        // Is liye render dobara ho (playersList par) aur buttons naye bane to
        // bhi kaam karega (seedha button par listener lagana re-render par chhoot jata hai).
        modal.addEventListener('click', (e) => {
            if (e.target === modal) { closeWWPPlayerPopup(); return; }
            const t = e.target;
            if (t && (t.id === 'wwp-popup-close' || (t.closest && t.closest('#wwp-popup-close')))) { closeWWPPlayerPopup(); return; }
            const btn = (t && t.closest) ? t.closest('button') : null;
            if (!btn || !btn.id) return;
            const p = (wwpPlayers || []).find((x) => String(x.key || '') === String(wwpPopupKey || ''));
            if (!p) return;
            const key = String(p.key || '');
            const st = String(p.status || 'active');
            if (btn.id === 'wwp-ban-btn') {
                const ns = st === 'banned' ? 'active' : 'banned';
                try { setLocalPlayerStatus(key, ns); } catch (e) {}
                adminSetPlayerStatus(key, ns);
            } else if (btn.id === 'wwp-disable-btn') {
                const ns = st === 'disabled' ? 'active' : 'disabled';
                try { setLocalPlayerStatus(key, ns); } catch (e) {}
                adminSetPlayerStatus(key, ns);
            } else if (btn.id === 'wwp-gift-diamonds-btn') {
                const amtEl = document.getElementById('wwp-gift-diamonds-amt');
                adminSendGift(key, { type: 'diamonds', amount: Math.floor(Number(amtEl ? amtEl.value : 0) || 0) });
            } else if (btn.id === 'wwp-gift-coins-btn') {
                const amtEl = document.getElementById('wwp-gift-coins-amt');
                adminSendGift(key, { type: 'coins', amount: Math.floor(Number(amtEl ? amtEl.value : 0) || 0) });
            } else if (btn.id === 'wwp-gift-skin-btn') {
                adminSendGift(key, wwpSkinGiftFromSelect(document.getElementById('wwp-gift-skin-sel'), 'skin'));
            } else if (btn.id === 'wwp-gift-char-btn') {
                adminSendGift(key, wwpSkinGiftFromSelect(document.getElementById('wwp-gift-char-sel'), 'character'));
            }
        });
        // Escape se bhi band ho.
        document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && wwpPopupKey) closeWWPPlayerPopup(); });
    }
    modal.style.display = 'flex';
    renderWWPPlayerPopup(p);
}
function closeWWPPlayerPopup() {
    wwpPopupKey = null;
    try { const m = document.getElementById('wwp-player-popup'); if (m) m.style.display = 'none'; } catch (e) {}
}
// 👑 Toggle foran dikhao — Ban dabate hi button UNBAN ban jaye (server ka
// jawab aane se pehle). Server ki playersList aate hi asal status se dobara
// render hoga (galat optimistic update ho to wahi theek kar dega).
function setLocalPlayerStatus(key, status) {
    try {
        const k = String(key || '');
        if (!k) return;
        const p = (wwpPlayers || []).find((x) => String(x.key || '') === k);
        if (p) p.status = status;
        if (wwpPermanent[k]) wwpPermanent[k].status = status;
        try { renderWWPList(); } catch (e) {}
        if (wwpPopupKey === k && p) { try { renderWWPPlayerPopup(p); } catch (e) {} }
    } catch (e) {}
}
// 👑 Banned/disabled player ko lobby me laal banner dikhao (persistent).
// "YOU ARE BANNED / YOU ARE DISABLED" saaf likha ho (Jimmy: u r disable).
function showAccountStatusBanner() {
    if (typeof document === 'undefined') return;
    if (!amBanned && !amDisabled) return;
    let b = document.getElementById('account-status-banner');
    if (!b) {
        b = document.createElement('div');
        b.id = 'account-status-banner';
        b.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:1000001;text-align:center;padding:10px;font-family:monospace;font-size:14px;font-weight:900;color:#fff;';
        document.body.appendChild(b);
    }
    b.style.display = 'block';
    b.style.background = amBanned ? '#aa0000' : '#aa6600';
    b.textContent = amBanned ? '🚫 YOU ARE BANNED by the admin — you cannot play.' : '⛔ YOU ARE DISABLED by the admin — you cannot play.';
}
function hideAccountStatusBanner() {
    try { const b = document.getElementById('account-status-banner'); if (b) b.style.display = 'none'; } catch (e) {}
}
// 👑 Ban/disable status localStorage me bachao — page reload par bhi
// PLAY button pehle se disabled rahe. Server 'profileAccepted' bhejta hai
// (unban/enable ke baad), tab ye flag saaf hota hai.
function accountStatusKey() { return 'pointerx_account_status'; }
function loadAccountStatus() {
    try {
        const s = localStorage.getItem(accountStatusKey()) || '';
        amBanned = (s === 'banned');
        amDisabled = (s === 'disabled');
    } catch (e) { amBanned = false; amDisabled = false; }
}
function saveAccountStatus(s) {
    try {
        if (s) localStorage.setItem(accountStatusKey(), s);
        else localStorage.removeItem(accountStatusKey());
    } catch (e) {}
}
// 👑 PLAY button ko visibly disable karo (banned/disabled player ki screen par).
// PLAY button pe label .play-label-text span me hota hai (skewed orange button,
// text counter-skew + italic) — label wahan likho (🚫 BANNED / ⛔ DISABLED /
// ⏳ WAIT... / PLAY). READY button pe span nahi hota, wahan purana text-node
// rasta fallback hai.
function setPlayButtonLabel(btn, label) {
    try {
        const t = (btn && typeof btn.querySelector === 'function') ? btn.querySelector('.play-label-text') : null;
        if (t) { t.textContent = label; return; }
        const nodes = btn.childNodes;
        for (let i = 0; i < nodes.length; i++) {
            if (nodes[i].nodeType === 3) { nodes[i].textContent = label; return; }
        }
        btn.insertBefore(document.createTextNode(label), btn.firstChild);
    } catch (e) {}
}
function updatePlayButtonsDisabled() {
    if (typeof document === 'undefined') return;
    const blocked = amBanned || amDisabled;
    let label = amBanned ? '🚫 BANNED' : amDisabled ? '⛔ DISABLED' : 'PLAY';
    // 👥 Lobby me aur log hain aur sab ready nahi — PLAY block (READY ka wait).
    const groupBlocked = !blocked && lobbyGroupHasOthers() && !lobbyGroupAllReady();
    if (groupBlocked) label = '⏳ WAIT...';
    ['join-btn', 'start-google-game'].forEach((id) => {
        const btn = document.getElementById(id);
        if (!btn) return;
        const dis = blocked || groupBlocked;
        try { btn.disabled = dis; } catch (e) {}
        btn.style.opacity = dis ? '0.45' : '';
        btn.style.cursor = dis ? 'not-allowed' : '';
        setPlayButtonLabel(btn, label);
    });
}
function renderWWPPlayerPopup(p) {
    if (typeof document === 'undefined' || !p) return;
    const body = document.getElementById('wwp-popup-body');
    if (!body) return;
    const nm = String(p.name || 'Player');
    const pid = String(p.playerId || '??????');
    const pfp = String(p.pfp || '');
    const st = String(p.status || 'active');
    const locText = (typeof locationText === 'function') ? locationText(p.loc || null) : ''; // 📍 City, Region, Country.
    const isBanned = st === 'banned';
    const isDisabled = st === 'disabled';
    const statusHtml = isBanned
        ? '<span style="color:#ff4444;font-weight:900;">🚫 BANNED</span>'
        : isDisabled
        ? '<span style="color:#ffaa00;font-weight:900;">⛔ DISABLED</span>'
        : '<span style="color:#00ff88;font-weight:900;">✅ ACTIVE</span>';
    const img = pfp
        ? '<img src="' + escapeHtml(pfp) + '" style="width:56px;height:56px;border-radius:50%;object-fit:cover;flex-shrink:0;" alt="">'
        : '<div style="width:56px;height:56px;border-radius:50%;background:#334155;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:24px;flex-shrink:0;">' + escapeHtml(nm.charAt(0).toUpperCase()) + '</div>';
    body.innerHTML = `
        <div style="display:flex;gap:12px;align-items:center;background:rgba(255,255,255,0.06);border-radius:8px;padding:10px;">
            ${img}
            <div style="flex:1;min-width:0;">
                <div style="font-size:16px;font-weight:900;">${escapeHtml(nm)} <span style="color:#ffd700;">#${escapeHtml(pid)}</span></div>
                <div style="font-size:12px;color:#aaa;">${p.isGoogle ? 'Google' : 'Guest'} • ${p.online ? '<span style="color:#00ff88;">● Online</span>' : '<span style="color:#888;">○ Offline</span>'}</div>
                <div style="font-size:12px;margin-top:2px;">Status: ${statusHtml}</div>
            </div>
        </div>
        <div style="font-size:12px;font-weight:900;color:#00d2ff;margin-top:14px;">📍 LOCATION</div>
        <div style="font-size:13px;margin-top:6px;background:rgba(255,255,255,0.06);border-radius:8px;padding:10px;">${locText ? '📍 ' + escapeHtml(locText) : '<span style="color:#888;">Location not shared — the player did not allow it or it has not arrived yet.</span>'}</div>
        <div style="font-size:12px;font-weight:900;color:#ff8888;margin-top:14px;">🛡️ MODERATION</div>
        <div style="display:flex;gap:8px;margin-top:6px;">
            <button id="wwp-ban-btn" style="flex:1;padding:10px;font-size:13px;font-weight:900;background:${isBanned ? '#00ff88' : '#ff4444'};color:${isBanned ? '#111' : '#fff'};border:none;border-radius:6px;cursor:pointer;">${isBanned ? '✅ UNBAN' : '🚫 BAN'}</button>
            <button id="wwp-disable-btn" style="flex:1;padding:10px;font-size:13px;font-weight:900;background:${isDisabled ? '#00ff88' : '#ffaa00'};color:#111;border:none;border-radius:6px;cursor:pointer;">${isDisabled ? '✅ ENABLE' : '⛔ DISABLE'}</button>
        </div>
        <div style="font-size:12px;font-weight:900;color:#ffd700;margin-top:14px;">🎁 SEND GIFTS (admin — FREE, not taken from your balance)</div>
        <div style="display:flex;gap:8px;align-items:center;margin-top:8px;">
            <input id="wwp-gift-diamonds-amt" type="number" min="1" value="10" style="flex:1;padding:8px;font-size:13px;background:#111;color:#fff;border:1px solid #444;border-radius:6px;outline:none;">
            <button id="wwp-gift-diamonds-btn" style="padding:8px 12px;font-size:12px;font-weight:900;background:#b388ff;color:#111;border:none;border-radius:6px;cursor:pointer;">SEND 💎</button>
        </div>
        <div style="display:flex;gap:8px;align-items:center;margin-top:8px;">
            <input id="wwp-gift-coins-amt" type="number" min="1" value="100" style="flex:1;padding:8px;font-size:13px;background:#111;color:#fff;border:1px solid #444;border-radius:6px;outline:none;">
            <button id="wwp-gift-coins-btn" style="padding:8px 12px;font-size:12px;font-weight:900;background:#ffd700;color:#111;border:none;border-radius:6px;cursor:pointer;">SEND 🪙</button>
        </div>
        <div style="display:flex;gap:8px;align-items:center;margin-top:8px;">
            <select id="wwp-gift-skin-sel" style="flex:1;padding:8px;font-size:12px;background:#111;color:#fff;border:1px solid #444;border-radius:6px;outline:none;">${wwpSkinOptionsHtml()}</select>
            <button id="wwp-gift-skin-btn" style="padding:8px 12px;font-size:12px;font-weight:900;background:#00ffcc;color:#111;border:none;border-radius:6px;cursor:pointer;">SEND 🎨 SKIN</button>
        </div>
        <div style="display:flex;gap:8px;align-items:center;margin-top:8px;">
            <select id="wwp-gift-char-sel" style="flex:1;padding:8px;font-size:12px;background:#111;color:#fff;border:1px solid #444;border-radius:6px;outline:none;">${wwpSkinOptionsHtml()}</select>
            <button id="wwp-gift-char-btn" style="padding:8px 12px;font-size:12px;font-weight:900;background:#2a6cff;color:#fff;border:none;border-radius:6px;cursor:pointer;">SEND 👤 CHARACTER</button>
        </div>
        <div style="font-size:11px;color:#888;margin-top:10px;">Skin = goes to the player inventory gifts (they equip it themselves). Character = equips immediately + also appears in gifts.</div>`;
    // Buttons modal ki delegation se chalte hain (openWWPPlayerPopup me) —
    // yahan seedha listener nahi lagate, warna re-render par chhoot jata hai.
}
function wwpSkinGiftFromSelect(sel, type) {
    const id = sel ? String(sel.value || '') : '';
    if (id === '__myskin__') {
        let code = null;
        try { code = localStorage.getItem(skinCodeKey()); } catch (e) {}
        return { type, skinId: 'custom', skinName: 'MY SKIN', skinCode: code };
    }
    const item = INVENTORY_SKINS.find((s) => s.id === id) || INVENTORY_SKINS[0];
    return { type, skinId: item.id, skinName: item.name, skinCode: item.code || null };
}
function adminSetPlayerStatus(key, status) {
    if (!isModEmail()) return;
    try { socket.emit('adminSetStatus', { key, status }); } catch (e) {}
    try {
        const label = status === 'banned' ? 'banned' : status === 'disabled' ? 'disabled' : 'active (unbanned/enabled)';
        if (typeof lobbyToast === 'function') lobbyToast('Player ' + label + ' — done ✅');
    } catch (e) {}
}
function adminSendGift(key, gift) {
    if (!isModEmail() || !gift) return;
    // 🎁 Admin gifts FREE hain — admin ke apne balance se nahi kat-te
    // (game master ki tarah de raha hai). Is liye balance check nahi.
    if (gift.type === 'diamonds' || gift.type === 'coins') {
        const amt = Math.floor(Number(gift.amount) || 0);
        if (amt <= 0) { try { if (typeof lobbyToast === 'function') lobbyToast('Enter an amount of 1 or more.'); } catch (e) {} return; }
    }
    if ((gift.type === 'skin' || gift.type === 'character') && gift.skinCode !== null && typeof gift.skinCode === 'string' && !gift.skinCode.startsWith('PX1|')) {
        try { if (typeof lobbyToast === 'function') lobbyToast('Skin code is corrupted.'); } catch (e) {} return;
    }
    try { socket.emit('adminGift', { key, gift }); } catch (e) {}
}
// 🎁 GIFTED SKINS — admin sent this hui skins (per-account save).
// INVENTORY me "GIFTS" section me dikhti hain, wahan se EQUIP hoti hain.
function giftedSkinsKey() { return (typeof skinAccountId !== 'undefined' && skinAccountId) ? ('pointerx_gifted_skins_' + skinAccountId) : 'pointerx_gifted_skins_v1'; }
function loadGiftedSkins() {
    try {
        const raw = localStorage.getItem(giftedSkinsKey());
        const arr = raw ? JSON.parse(raw) : [];
        return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
}
function saveGiftedSkins(list) {
    try { localStorage.setItem(giftedSkinsKey(), JSON.stringify(list || [])); } catch (e) {}
}
function addGiftedSkin(gift) {
    const list = loadGiftedSkins();
    const code = (gift && gift.skinCode !== undefined) ? gift.skinCode : null;
    const id = String((gift && gift.skinId) || 'custom');
    // Duplicate na ho (wahi code dobara na aaye).
    if (list.some((g) => String(g.code || '') === String(code || '') && String(g.id || '') === id)) return list;
    list.push({ id, name: String((gift && gift.skinName) || 'Gifted Skin'), code, from: String((gift && gift.from) || 'Admin'), at: (gift && gift.at) || Date.now() });
    saveGiftedSkins(list);
    return list;
}
function equipGiftedSkin(idx) {
    const list = loadGiftedSkins();
    const item = list[idx];
    if (!item) return;
    if (item.code) {
        const skin = decodeSkinCode(item.code);
        if (!skin) { try { lobbyToast('Gifted skin could not be equipped — code is corrupted.'); } catch (e) {} return; }
        currentSkin = cloneSkin(skin);
        try { localStorage.setItem(skinCodeKey(), encodeSkinCode(currentSkin)); } catch (e) {}
    } else {
        // ORIGINAL — plain Steve.
        currentSkin = null;
        try { localStorage.removeItem(skinCodeKey()); } catch (e) {}
        try { localStorage.removeItem(SKIN_CODE_KEY); } catch (e) {}
    }
    draftSkin = null;
    try { applySkinToAll(); } catch (e) {}
    try { renderInventoryPanel(); } catch (e) {}
    try { sendMySkinToServer(); } catch (e) {}
    try { lobbyToast('Gifted skin equipped: ' + item.name); } catch (e) {}
}

// Ek doosre player par uski apni skin lagao (server se aaya hua code).
// code khaali ('') hai to original Steve (koi skin nahi). code undefined
// hai to purana server/client hai — apni skin hi rehne do.
function applyPlayerSkin(p, code) {
    if (!p || !p.parts) return;
    if (typeof code === 'string' && code) {
        const skin = decodeSkinCode(code);
        if (skin) { p.skin = skin; p.skinCode = code; applySkinToCharacter(p.parts, skin); return; }
    }
    if (code === '') {
        p.skin = null; p.skinCode = '';
        restoreSkinToCharacter(p.parts);
        return;
    }
}

function updatePartProperty(partName, prop, valStr) {
    let v = parseFloat(valStr);
    if (isNaN(v)) return;
    lobbyCustomParts[partName][prop] = v;
    try {
        if (typeof localStorage !== 'undefined') {
            localStorage.setItem(`pointerx_custom_${partName}_${prop}`, String(v));
        }
    } catch (e) {}
    applyCustomTransformsToParts(lobbySteveParts);
    applyLobbyCrouchPose();
    // LEG-ROTATE-FIX-v2: taang ki rotation seedha lobby character par bhi
    // lagao — applyLobbyCrouchPose ke BAAD, taake koi bhi beech ka step
    // use wapas na le ja sake. Taang ab slider drag karte hi hilegi.
    // (Version check: served app.js me 'LEG-ROTATE-FIX-v2' search karo.)
    try {
        if (lobbySteveParts && (partName === 'leftLeg' || partName === 'rightLeg')) {
            const leg = partName === 'leftLeg' ? lobbySteveParts.leftLeg : lobbySteveParts.rightLeg;
            const cfg = lobbyCustomParts[partName];
            if (leg && cfg) leg.rotation.set(cfg.rotX, cfg.rotY, cfg.rotZ);
        }
    } catch (e) {}
    const valEl = document.getElementById(`val-${partName}-${prop}`);
    if (valEl) valEl.textContent = v.toFixed(2);
}

function setLobbyPlayerSize(size) {
    let v = parseFloat(size);
    if (isNaN(v)) return;
    v = Math.min(1, Math.max(0.3, v));
    lobbyPlayerSize = v;
    try { if (typeof localStorage !== 'undefined') localStorage.setItem('pointerx_lobby_player_size', String(v)); } catch (e) {}
    if (lobbyCharacter) setPlayerScale(lobbyCharacter, v);
    if (lobbyPlatform) lobbyPlatform.scale.set((v / 0.5) * lobbyShadowScale, (v / 0.5) * lobbyShadowScale, 1);
    const val = document.getElementById('lobby-size-value');
    if (val) val.textContent = v.toFixed(2);
}

function setLobbyPlayerRotate(deg) {
    let v = parseFloat(deg);
    if (isNaN(v)) return;
    v = Math.min(180, Math.max(-180, v));
    lobbyPlayerRotate = v;
    try { if (typeof localStorage !== 'undefined') localStorage.setItem('pointerx_lobby_player_rotate', String(v)); } catch (e) {}
    if (lobbyCharacter) lobbyCharacter.rotation.y = v * Math.PI / 180;
    const val = document.getElementById('lobby-rotate-value');
    if (val) val.textContent = v.toFixed(0) + '°';
    const sl = document.getElementById('lobby-rotate-slider');
    if (sl) sl.value = String(v);
}

function setLobbyShadowScale(vIn) {
    let v = parseFloat(vIn);
    if (isNaN(v)) return;
    v = Math.min(2, Math.max(0.3, v));
    lobbyShadowScale = v;
    try { if (typeof localStorage !== 'undefined') localStorage.setItem('pointerx_lobby_shadow_scale', String(v)); } catch (e) {}
    if (lobbyPlatform) lobbyPlatform.scale.set((lobbyPlayerSize / 0.5) * v, (lobbyPlayerSize / 0.5) * v, 1);
    const val = document.getElementById('lobby-shadow-value');
    if (val) val.textContent = v.toFixed(2);
    const sl = document.getElementById('lobby-shadow-slider');
    if (sl) sl.value = String(v);
}

function applyLobbyGunTransform() {
    if (!lobbyGunGroup) return;
    lobbyGunGroup.position.set(lobbyGunX, lobbyGunY, lobbyGunZ);
    lobbyGunGroup.scale.set(lobbyGunScale, lobbyGunScale, lobbyGunScale);
}

function setLobbyGunX(vIn) {
    let v = parseFloat(vIn);
    if (isNaN(v)) return;
    v = Math.min(0.6, Math.max(-0.6, v));
    lobbyGunX = v;
    try { if (typeof localStorage !== 'undefined') localStorage.setItem('pointerx_lobby_gun_x', String(v)); } catch (e) {}
    applyLobbyGunTransform();
    const val = document.getElementById('lobby-gun-x-value');
    if (val) val.textContent = v.toFixed(2);
    const sl = document.getElementById('lobby-gun-x-slider');
    if (sl) sl.value = String(v);
}

function setLobbyGunY(vIn) {
    let v = parseFloat(vIn);
    if (isNaN(v)) return;
    v = Math.min(1.35, Math.max(0.6, v));
    lobbyGunY = v;
    try { if (typeof localStorage !== 'undefined') localStorage.setItem('pointerx_lobby_gun_y', String(v)); } catch (e) {}
    applyLobbyGunTransform();
    const val = document.getElementById('lobby-gun-y-value');
    if (val) val.textContent = v.toFixed(2);
    const sl = document.getElementById('lobby-gun-y-slider');
    if (sl) sl.value = String(v);
}

function setLobbyGunScale(vIn) {
    let v = parseFloat(vIn);
    if (isNaN(v)) return;
    v = Math.min(2, Math.max(0.5, v));
    lobbyGunScale = v;
    try { if (typeof localStorage !== 'undefined') localStorage.setItem('pointerx_lobby_gun_scale', String(v)); } catch (e) {}
    applyLobbyGunTransform();
    const val = document.getElementById('lobby-gun-size-value');
    if (val) val.textContent = v.toFixed(2);
    const sl = document.getElementById('lobby-gun-size-slider');
    if (sl) sl.value = String(v);
}

function setLobbyGunZ(vIn) {
    let v = parseFloat(vIn);
    if (isNaN(v)) return;
    v = Math.min(1, Math.max(0.3, v));
    lobbyGunZ = v;
    try { if (typeof localStorage !== 'undefined') localStorage.setItem('pointerx_lobby_gun_z', String(v)); } catch (e) {}
    applyLobbyGunTransform();
    const val = document.getElementById('lobby-gun-z-value');
    if (val) val.textContent = v.toFixed(2);
    const sl = document.getElementById('lobby-gun-z-slider');
    if (sl) sl.value = String(v);
}

function resetLobbyGun() {
    // RESET ab Jimmy ki baked look par le jata hai, purane factory pose par nahi.
    setLobbyGunX(0);
    setLobbyGunY(1.15);
    setLobbyGunZ(0.62);
    setLobbyGunScale(0.95);
}

// ---- Crouch pose (bethne ki position): Jimmy khud banata hai ----
// Sliders lobby me hain, SIT PREVIEW se lobby character beth kar dikhata
// hai, aur yehi values game me Shift wale crouch ki pose banti hain.
function setCrouchHip(vIn) {
    let v = parseFloat(vIn); if (isNaN(v)) return;
    v = Math.min(1.2, Math.max(0, v)); crouchHip = v;
    try { if (typeof localStorage !== 'undefined') localStorage.setItem('pointerx_crouch_hip', String(v)); } catch (e) {}
    applyLobbyCrouchPose();
    const val = document.getElementById('lobby-crouch-hip-value'); if (val) val.textContent = v.toFixed(2);
    const sl = document.getElementById('lobby-crouch-hip-slider'); if (sl) sl.value = String(v);
}
function setCrouchKnee(vIn) {
    let v = parseFloat(vIn); if (isNaN(v)) return;
    v = Math.min(2, Math.max(0, v)); crouchKnee = v;
    try { if (typeof localStorage !== 'undefined') localStorage.setItem('pointerx_crouch_knee', String(v)); } catch (e) {}
    applyLobbyCrouchPose();
    const val = document.getElementById('lobby-crouch-knee-value'); if (val) val.textContent = v.toFixed(2);
    const sl = document.getElementById('lobby-crouch-knee-slider'); if (sl) sl.value = String(v);
}
function setCrouchDrop(vIn) {
    let v = parseFloat(vIn); if (isNaN(v)) return;
    v = Math.min(0.3, Math.max(0, v)); crouchDrop = v;
    try { if (typeof localStorage !== 'undefined') localStorage.setItem('pointerx_crouch_drop', String(v)); } catch (e) {}
    applyLobbyCrouchPose();
    const val = document.getElementById('lobby-crouch-drop-value'); if (val) val.textContent = v.toFixed(2);
    const sl = document.getElementById('lobby-crouch-drop-slider'); if (sl) sl.value = String(v);
}
function resetCrouchPose() {
    setCrouchHip(0.6);
    setCrouchKnee(1.6);
    setCrouchDrop(0.23);
}
function setLobbyCrouchPreview(on) {
    lobbyCrouchPreview = !!on;
    try { if (typeof localStorage !== 'undefined') localStorage.setItem('pointerx_crouch_preview', lobbyCrouchPreview ? '1' : '0'); } catch (e) {}
    applyLobbyCrouchPose();
    const btn = document.getElementById('lobby-crouch-preview-btn');
    if (btn) btn.textContent = lobbyCrouchPreview ? 'STAND UP (CLOSE PREVIEW)' : 'SIT PREVIEW (SEE IT SITTING)';
}
function applyLobbyCrouchPose() {
    if (!lobbyCharacter || !lobbySteveParts) return;
    const baseLegL = (lobbyCustomParts.leftLeg) ? lobbyCustomParts.leftLeg.rotX : 0;
    const baseLegR = (lobbyCustomParts.rightLeg) ? lobbyCustomParts.rightLeg.rotX : 0;
    const baseKneeL = (lobbyCustomParts.leftKnee) ? lobbyCustomParts.leftKnee.rotX : 0;
    const baseKneeR = (lobbyCustomParts.rightKnee) ? lobbyCustomParts.rightKnee.rotX : 0;
    if (lobbyCrouchPreview) {
        // Betha hua: thigh aage, knee bend, poora group neeche — pair
        // zameen par rehte hain kyunki drop bend ke barabar hai. Knee
        // bend quaternion se lagta hai taake shin peeche jaye, side me nahi.
        // Taang ki rotY/rotZ CUSTOM wali rehti hai (baked/saved pose) —
        // pehle yahan -0.08/0.08 hardcode tha, is liye lobby me taang
        // slider se hilti hi nahi thi (game me custom dikhti thi).
        lobbySteveParts.leftLeg.rotation.set(baseLegL - crouchHip, lobbyCustomParts.leftLeg.rotY, lobbyCustomParts.leftLeg.rotZ);
        lobbySteveParts.rightLeg.rotation.set(baseLegR - crouchHip, lobbyCustomParts.rightLeg.rotY, lobbyCustomParts.rightLeg.rotZ);
        applyKneeBend(lobbySteveParts.leftKneeMesh, lobbySteveParts.leftLeg.rotation, lobbyCustomParts.leftKnee, crouchKnee);
        applyKneeBend(lobbySteveParts.rightKneeMesh, lobbySteveParts.rightLeg.rotation, lobbyCustomParts.rightKnee, crouchKnee);
        lobbyCharacter.position.y = -crouchDrop * lobbyPlayerSize * PLAYER_HEIGHT_RATIO;
    } else {
        // Khara hua: lobby ki normal pose wapas — CUSTOM taang pose,
        // (0,0,±0.08) hardcode nahi. Warna slider drag karne par bhi
        // taang hilti nahi thi (updatePartProperty ke baad ye function
        // use wapas 0 par le aata tha), aur game me custom dikhta tha.
        lobbySteveParts.leftLeg.rotation.set(baseLegL, lobbyCustomParts.leftLeg.rotY, lobbyCustomParts.leftLeg.rotZ);
        lobbySteveParts.rightLeg.rotation.set(baseLegR, lobbyCustomParts.rightLeg.rotY, lobbyCustomParts.rightLeg.rotZ);
        lobbySteveParts.leftKneeMesh.rotation.set(baseKneeL, lobbyCustomParts.leftKnee.rotY, lobbyCustomParts.leftKnee.rotZ);
        lobbySteveParts.rightKneeMesh.rotation.set(baseKneeR, lobbyCustomParts.rightKnee.rotY, lobbyCustomParts.rightKnee.rotZ);
        lobbyCharacter.position.y = 0;
    }
}

// ---- In-game gun editor: doosre player ki gun par click (crosshair) ya G ----
function applyInGameGunTransform() {
    inGameGunGroups.forEach((g) => {
        if (!g) return;
        const arm = g.userData.armGroup;
        const pm = g.userData.playerMesh;
        if (arm && pm) {
            // Gun haath se pinned hai — editor values character space me
            // hain, is liye pehle playerMesh par wapas lao, values lagao,
            // phir haath se dobara jodo (world pose wahi rehti hai).
            pm.attach(g);
            g.position.set(inGameGunPosX, inGameGunPosY, inGameGunPosZ);
            g.rotation.set(inGameGunRotX * Math.PI / 180, inGameGunRotY * Math.PI / 180, 0);
            arm.attach(g);
        } else {
            g.position.set(inGameGunPosX, inGameGunPosY, inGameGunPosZ);
            g.rotation.set(inGameGunRotX * Math.PI / 180, inGameGunRotY * Math.PI / 180, 0);
        }
    });
}

function syncInGameGunEditor() {
    const setVal = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
    const setSlider = (id, v) => { const el = document.getElementById(id); if (el) el.value = String(v); };
    setVal('ig-gun-rotX-value', inGameGunRotX.toFixed(0) + '°'); setSlider('ig-gun-rotX-slider', inGameGunRotX);
    setVal('ig-gun-rotY-value', inGameGunRotY.toFixed(0) + '°'); setSlider('ig-gun-rotY-slider', inGameGunRotY);
    setVal('ig-gun-posX-value', inGameGunPosX.toFixed(2)); setSlider('ig-gun-posX-slider', inGameGunPosX);
    setVal('ig-gun-posY-value', inGameGunPosY.toFixed(2)); setSlider('ig-gun-posY-slider', inGameGunPosY);
    setVal('ig-gun-posZ-value', inGameGunPosZ.toFixed(2)); setSlider('ig-gun-posZ-slider', inGameGunPosZ);
}

function setInGameGunRotX(vIn) {
    let v = parseFloat(vIn); if (isNaN(v)) return;
    v = Math.min(60, Math.max(-60, v)); inGameGunRotX = v;
    try { if (typeof localStorage !== 'undefined') localStorage.setItem('pointerx_ingame_gun_rotX', String(v)); } catch (e) {}
    applyInGameGunTransform(); syncInGameGunEditor();
}

function setInGameGunRotY(vIn) {
    let v = parseFloat(vIn); if (isNaN(v)) return;
    v = Math.min(60, Math.max(-60, v)); inGameGunRotY = v;
    try { if (typeof localStorage !== 'undefined') localStorage.setItem('pointerx_ingame_gun_rotY', String(v)); } catch (e) {}
    applyInGameGunTransform(); syncInGameGunEditor();
}

function setInGameGunPosX(vIn) {
    let v = parseFloat(vIn); if (isNaN(v)) return;
    v = Math.min(1, Math.max(-1, v)); inGameGunPosX = v;
    try { if (typeof localStorage !== 'undefined') localStorage.setItem('pointerx_ingame_gun_posX', String(v)); } catch (e) {}
    applyInGameGunTransform(); syncInGameGunEditor();
}

function setInGameGunPosY(vIn) {
    let v = parseFloat(vIn); if (isNaN(v)) return;
    v = Math.min(2, Math.max(0.6, v)); inGameGunPosY = v;
    try { if (typeof localStorage !== 'undefined') localStorage.setItem('pointerx_ingame_gun_posY', String(v)); } catch (e) {}
    applyInGameGunTransform(); syncInGameGunEditor();
}

function setInGameGunPosZ(vIn) {
    let v = parseFloat(vIn); if (isNaN(v)) return;
    v = Math.min(1, Math.max(-0.5, v)); inGameGunPosZ = v;
    try { if (typeof localStorage !== 'undefined') localStorage.setItem('pointerx_ingame_gun_posZ', String(v)); } catch (e) {}
    applyInGameGunTransform(); syncInGameGunEditor();
}

function resetInGameGun() {
    setInGameGunRotX(5); setInGameGunRotY(0); setInGameGunPosX(-0.1); setInGameGunPosY(1.65); setInGameGunPosZ(0.4);
}

function applyInGamePlayerTransform() {
    Object.values(otherPlayers).forEach((pl) => {
        if (!pl.mesh) return;
        setPlayerScale(pl.mesh, inGamePlayerSize);
        pl.mesh.rotation.y = (pl.lastYaw || 0) + Math.PI + inGamePlayerRotate * Math.PI / 180;
    });
}

function syncInGamePlayerEditor() {
    const setVal = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
    const setSlider = (id, v) => { const el = document.getElementById(id); if (el) el.value = String(v); };
    setVal('ig-player-size-value', inGamePlayerSize.toFixed(2)); setSlider('ig-player-size-slider', inGamePlayerSize);
    setVal('ig-player-rotate-value', inGamePlayerRotate.toFixed(0) + '°'); setSlider('ig-player-rotate-slider', inGamePlayerRotate);
    setVal('ig-pushup-height-value', inGamePushupHeight.toFixed(2)); setSlider('ig-pushup-height-slider', inGamePushupHeight);
}

function setInGamePlayerSize(vIn) {
    let v = parseFloat(vIn); if (isNaN(v)) return;
    v = Math.min(2, Math.max(0.3, v)); inGamePlayerSize = v;
    try { if (typeof localStorage !== 'undefined') localStorage.setItem('pointerx_ingame_player_size', String(v)); } catch (e) {}
    applyInGamePlayerTransform(); syncInGamePlayerEditor();
}

function setInGamePlayerRotate(vIn) {
    let v = parseFloat(vIn); if (isNaN(v)) return;
    v = Math.min(180, Math.max(-180, v)); inGamePlayerRotate = v;
    try { if (typeof localStorage !== 'undefined') localStorage.setItem('pointerx_ingame_player_rotate', String(v)); } catch (e) {}
    applyInGamePlayerTransform(); syncInGamePlayerEditor();
}

function resetInGamePlayer() {
    setInGamePlayerSize(1); setInGamePlayerRotate(0);
}

// 💪 Pushup height — in-game editor (G) se set hoti hai, save rehti hai.
// Kam value = body zameen ke zyada paas (ghus sakta hai), zyada = upar.
function setInGamePushupHeight(vIn) {
    let v = parseFloat(vIn); if (isNaN(v)) return;
    v = Math.min(0.8, Math.max(0.3, v)); inGamePushupHeight = v;
    try { if (typeof localStorage !== 'undefined') localStorage.setItem('pointerx_ingame_pushup_height', String(v)); } catch (e) {}
    const slider = document.getElementById('ig-pushup-height-slider');
    if (slider) slider.value = String(v);
    const label = document.getElementById('ig-pushup-height-value');
    if (label) label.textContent = v.toFixed(2);
}

function updateInGamePartProperty(partName, prop, valStr) {
    let v = parseFloat(valStr); if (isNaN(v)) return;
    lobbyCustomParts[partName][prop] = v;
    try { if (typeof localStorage !== 'undefined') localStorage.setItem(`pointerx_custom_${partName}_${prop}`, String(v)); } catch (e) {}
    applyCustomTransformsToParts(lobbySteveParts);
    Object.values(otherPlayers).forEach((pl) => { if (pl.parts) applyCustomTransformsToParts(pl.parts); });
    const valEl = document.getElementById(`ig-val-${partName}-${prop}`);
    if (valEl) valEl.textContent = v.toFixed(2);
}

function resetInGameParts() {
    partNames.forEach((partName) => {
        ['scale', 'rotX', 'rotY', 'rotZ', 'posX', 'posY', 'posZ'].forEach((prop) => {
            const baked = DEFAULT_LOOK_CUSTOM_PARTS[partName] && DEFAULT_LOOK_CUSTOM_PARTS[partName][prop] !== undefined
                ? DEFAULT_LOOK_CUSTOM_PARTS[partName][prop]
                : (prop === 'scale' ? 1 : 0);
            const def = baked;
            lobbyCustomParts[partName][prop] = def;
            try { if (typeof localStorage !== 'undefined') localStorage.setItem(`pointerx_custom_${partName}_${prop}`, String(def)); } catch (e) {}
        });
    });
    applyCustomTransformsToParts(lobbySteveParts);
    Object.values(otherPlayers).forEach((pl) => { if (pl.parts) applyCustomTransformsToParts(pl.parts); });
    syncInGamePartsEditor();
}

function syncInGamePartsEditor() {
    document.querySelectorAll('.ig-custom-part-input').forEach((input) => {
        const partName = input.dataset.part;
        const prop = input.dataset.prop;
        if (lobbyCustomParts[partName] && lobbyCustomParts[partName][prop] !== undefined) {
            input.value = String(lobbyCustomParts[partName][prop]);
            const valEl = document.getElementById(`ig-val-${partName}-${prop}`);
            if (valEl) valEl.textContent = lobbyCustomParts[partName][prop].toFixed(2);
        }
    });
}

function buildInGamePartsHtml() {
    const partLabels = { head: 'HEAD', body: 'BODY', leftArm: 'LEFT ARM', rightArm: 'RIGHT ARM', leftLeg: 'LEFT LEG', rightLeg: 'RIGHT LEG', leftElbow: 'LEFT ELBOW (BEND)', rightElbow: 'RIGHT ELBOW (BEND)', leftKnee: 'LEFT KNEE (BEND)', rightKnee: 'RIGHT KNEE (BEND)' };
    let html = '';
    partNames.forEach((pKey) => {
        const cfg = lobbyCustomParts[pKey];
        const isElbow = pKey === 'leftElbow' || pKey === 'rightElbow' || pKey === 'leftKnee' || pKey === 'rightKnee'; // joint: elbow ya knee, sirf RotX/RotY
        html += '<div style="background:rgba(255,255,255,0.04); padding:8px; border-radius:6px; margin-top:8px;">';
        html += '<div style="font-size:12px; font-weight:bold; color:' + (isElbow ? '#ffaa00' : '#00ffcc') + '; margin-bottom:4px;">' + partLabels[pKey] + '</div>';
        if (!isElbow) {
            html += '<div style="font-size:10px; color:#aaa;">Scale: <span id="ig-val-' + pKey + '-scale">' + cfg.scale.toFixed(2) + '</span></div>';
            html += '<input type="range" class="ig-custom-part-input" data-part="' + pKey + '" data-prop="scale" min="0.3" max="2.0" step="0.05" value="' + cfg.scale + '" style="width:100%; accent-color:#00ffcc;">';
        }
        html += '<div style="display:flex; gap:4px; margin-top:4px;">';
        html += '<div style="flex:1;"><div style="font-size:9px; color:#aaa;">Rot X: <span id="ig-val-' + pKey + '-rotX">' + cfg.rotX.toFixed(2) + '</span></div><input type="range" class="ig-custom-part-input" data-part="' + pKey + '" data-prop="rotX" min="-3.14" max="3.14" step="0.1" value="' + cfg.rotX + '" style="width:100%; accent-color:#ffaa00;"></div>';
        html += '<div style="flex:1;"><div style="font-size:9px; color:#aaa;">Rot Y: <span id="ig-val-' + pKey + '-rotY">' + cfg.rotY.toFixed(2) + '</span></div><input type="range" class="ig-custom-part-input" data-part="' + pKey + '" data-prop="rotY" min="-3.14" max="3.14" step="0.1" value="' + cfg.rotY + '" style="width:100%; accent-color:#ffaa00;"></div>';
        html += '</div>';
        if (!isElbow) {
            html += '<div style="display:flex; gap:4px; margin-top:4px;">';
            html += '<div style="flex:1;"><div style="font-size:9px; color:#aaa;">Rot Z: <span id="ig-val-' + pKey + '-rotZ">' + cfg.rotZ.toFixed(2) + '</span></div><input type="range" class="ig-custom-part-input" data-part="' + pKey + '" data-prop="rotZ" min="-3.14" max="3.14" step="0.1" value="' + cfg.rotZ + '" style="width:100%; accent-color:#ffaa00;"></div>';
            html += '<div style="flex:1;"><div style="font-size:9px; color:#aaa;">Pos Y: <span id="ig-val-' + pKey + '-posY">' + cfg.posY.toFixed(2) + '</span></div><input type="range" class="ig-custom-part-input" data-part="' + pKey + '" data-prop="posY" min="-1.0" max="1.0" step="0.05" value="' + cfg.posY + '" style="width:100%; accent-color:#ff3333;"></div>';
            html += '</div>';
        }
        html += '</div>';
    });
    return html;
}

function closeInGameGunEditor() {
    isInGameGunEditing = false;
    const panel = document.getElementById('ingame-gun-editor');
    if (panel) panel.style.display = 'none';
}

function openInGameGunEditor() {
    // 🔒 Game me editor (G) sirf tab khule jab mod Gmail
    // (technowarrior924@gmail.com) se Google login ho.
    // Warna G dabane par kuch nahi hoga, goli normal chalegi.
    if (!isModEmail()) return;
    isInGameGunEditing = true;
    let panel = document.getElementById('ingame-gun-editor');
    if (!panel) {
        panel = document.createElement('div');
        panel.id = 'ingame-gun-editor';
        panel.style.cssText = 'position:fixed;top:70px;right:20px;width:300px;max-width:92vw;max-height:80vh;overflow-y:auto;background:rgba(0,0,0,0.92);border:2px solid #00d2ff;border-radius:12px;padding:14px;z-index:99999;color:white;font-family:monospace;';
        panel.innerHTML = `
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                <div style="font-weight:900;font-size:14px;color:#00d2ff;">IN-GAME PLAYER + GUN EDITOR</div>
                <button id="ig-gun-close" style="background:#222;color:#fff;border:1px solid #444;width:28px;height:28px;border-radius:4px;font-weight:bold;cursor:pointer;">✕</button>
            </div>
            <div style="font-size:11px;color:#aaa;line-height:1.5;margin-bottom:10px;">This is for other players (the ones you see in game) — gun, player size/rotate and parts, just like the lobby. Every change shows instantly and stays saved after refresh. THIS PANEL ONLY OPENS WITH G — firing at a player will not open it, firing always shoots. And it only opens when logged in with technowarrior924@gmail.com on Google. After closing, play again with Click to Start.</div>
            <hr style="border:0; border-top:1px solid #333; margin:12px 0;">
            <div style="font-size:12px; font-weight:bold; color:#00d2ff; text-align:left; margin-bottom:4px;">PLAYER SIZE / ROTATE (LOBBY JAISA)</div>
            <div style="text-align:left;margin-top:8px;">
                <div style="font-size:11px;color:#00ffcc;">PLAYER SIZE: <span id="ig-player-size-value">1.00</span></div>
                <div style="display:flex;gap:6px;margin-top:4px;">
                    <button id="ig-player-size-minus" style="flex:1;padding:6px;font-weight:bold;background:#2a6cff;color:white;border:none;border-radius:4px;cursor:pointer;">◀ SMALLER</button>
                    <button id="ig-player-size-plus" style="flex:1;padding:6px;font-weight:bold;background:#2a6cff;color:white;border:none;border-radius:4px;cursor:pointer;">BIGGER ▶</button>
                </div>
                <input type="range" id="ig-player-size-slider" min="0.3" max="2" step="0.05" value="1" style="width:100%;accent-color:#00ffcc;cursor:pointer;margin-top:4px;">
            </div>
            <div style="text-align:left;margin-top:8px;">
                <div style="font-size:11px;color:#00ffcc;">PLAYER ROTATE: <span id="ig-player-rotate-value">0°</span></div>
                <div style="display:flex;gap:6px;margin-top:4px;">
                    <button id="ig-player-rotate-left" style="flex:1;padding:6px;font-weight:bold;background:#2a6cff;color:white;border:none;border-radius:4px;cursor:pointer;font-size:11px;">◀ LEFT</button>
                    <button id="ig-player-rotate-right" style="flex:1;padding:6px;font-weight:bold;background:#2a6cff;color:white;border:none;border-radius:4px;cursor:pointer;font-size:11px;">RIGHT ▶</button>
                    <button id="ig-player-flip" style="flex:1;padding:6px;font-weight:bold;background:#ffaa00;color:#111;border:none;border-radius:4px;cursor:pointer;font-size:11px;">FLIP</button>
                </div>
                <input type="range" id="ig-player-rotate-slider" min="-180" max="180" step="5" value="0" style="width:100%;accent-color:#00ffcc;cursor:pointer;margin-top:4px;">
            </div>
            <div style="text-align:left;margin-top:8px;">
                <div style="font-size:11px;color:#00ffcc;">💪 PUSHUP HEIGHT: <span id="ig-pushup-height-value">0.45</span> <span style="color:#aaa;">(how high the body is above ground — too low and it sinks in)</span></div>
                <div style="display:flex;gap:6px;margin-top:4px;">
                    <button id="ig-pushup-height-minus" style="flex:1;padding:6px;font-weight:bold;background:#2a6cff;color:white;border:none;border-radius:4px;cursor:pointer;">◀ LOWER</button>
                    <button id="ig-pushup-height-plus" style="flex:1;padding:6px;font-weight:bold;background:#2a6cff;color:white;border:none;border-radius:4px;cursor:pointer;">HIGHER ▶</button>
                </div>
                <input type="range" id="ig-pushup-height-slider" min="0.3" max="0.8" step="0.05" value="0.45" style="width:100%;accent-color:#00ffcc;cursor:pointer;margin-top:4px;">
            </div>
            <hr style="border:0; border-top:1px solid #333; margin:12px 0;">
            <div style="font-size:12px; font-weight:bold; color:#ffc400; text-align:left; margin-bottom:4px;">ADVANCED PARTS (LOBBY JAISA)</div>
            ${buildInGamePartsHtml()}
            <div style="text-align:left;margin-top:8px;">
                <div style="font-size:11px;color:#00ffcc;">ROTATE X: <span id="ig-gun-rotX-value">0°</span></div>
                <div style="display:flex;gap:6px;margin-top:4px;">
                    <button id="ig-gun-rotX-minus" style="flex:1;padding:6px;font-weight:bold;background:#2a6cff;color:white;border:none;border-radius:4px;cursor:pointer;">◀ -5°</button>
                    <button id="ig-gun-rotX-plus" style="flex:1;padding:6px;font-weight:bold;background:#2a6cff;color:white;border:none;border-radius:4px;cursor:pointer;">+5° ▶</button>
                </div>
                <input type="range" id="ig-gun-rotX-slider" min="-60" max="60" step="5" value="0" style="width:100%;accent-color:#00ffcc;cursor:pointer;margin-top:4px;">
            </div>
            <div style="text-align:left;margin-top:8px;">
                <div style="font-size:11px;color:#00ffcc;">ROTATE Y: <span id="ig-gun-rotY-value">0°</span></div>
                <div style="display:flex;gap:6px;margin-top:4px;">
                    <button id="ig-gun-rotY-minus" style="flex:1;padding:6px;font-weight:bold;background:#2a6cff;color:white;border:none;border-radius:4px;cursor:pointer;">◀ -5°</button>
                    <button id="ig-gun-rotY-plus" style="flex:1;padding:6px;font-weight:bold;background:#2a6cff;color:white;border:none;border-radius:4px;cursor:pointer;">+5° ▶</button>
                </div>
                <input type="range" id="ig-gun-rotY-slider" min="-60" max="60" step="5" value="0" style="width:100%;accent-color:#00ffcc;cursor:pointer;margin-top:4px;">
            </div>
            <div style="text-align:left;margin-top:8px;">
                <div style="font-size:11px;color:#00ffcc;">POSITION X: <span id="ig-gun-posX-value">-0.44</span> <span style="color:#aaa;">(- = left, + = right)</span></div>
                <div style="display:flex;gap:6px;margin-top:4px;">
                    <button id="ig-gun-posX-minus" style="flex:1;padding:6px;font-weight:bold;background:#2a6cff;color:white;border:none;border-radius:4px;cursor:pointer;">◀ LEFT</button>
                    <button id="ig-gun-posX-plus" style="flex:1;padding:6px;font-weight:bold;background:#2a6cff;color:white;border:none;border-radius:4px;cursor:pointer;">RIGHT ▶</button>
                </div>
                <input type="range" id="ig-gun-posX-slider" min="-1" max="1" step="0.05" value="-0.44" style="width:100%;accent-color:#00ffcc;cursor:pointer;margin-top:4px;">
            </div>
            <div style="text-align:left;margin-top:8px;">
                <div style="font-size:11px;color:#00ffcc;">POSITION Z: <span id="ig-gun-posZ-value">0.15</span> <span style="color:#aaa;">(forward / back — left / right in side view)</span></div>
                <div style="display:flex;gap:6px;margin-top:4px;">
                    <button id="ig-gun-posZ-minus" style="flex:1;padding:6px;font-weight:bold;background:#2a6cff;color:white;border:none;border-radius:4px;cursor:pointer;">◀ BACK</button>
                    <button id="ig-gun-posZ-plus" style="flex:1;padding:6px;font-weight:bold;background:#2a6cff;color:white;border:none;border-radius:4px;cursor:pointer;">FORWARD ▶</button>
                </div>
                <input type="range" id="ig-gun-posZ-slider" min="-0.5" max="1" step="0.05" value="0.15" style="width:100%;accent-color:#00ffcc;cursor:pointer;margin-top:4px;">
            </div>
            <div style="text-align:left;margin-top:8px;">
                <div style="font-size:11px;color:#00ffcc;">POSITION Y: <span id="ig-gun-posY-value">1.55</span> <span style="color:#aaa;">(up / down)</span></div>
                <div style="display:flex;gap:6px;margin-top:4px;">
                    <button id="ig-gun-posY-up" style="flex:1;padding:6px;font-weight:bold;background:#2a6cff;color:white;border:none;border-radius:4px;cursor:pointer;">▲ UP</button>
                    <button id="ig-gun-posY-down" style="flex:1;padding:6px;font-weight:bold;background:#2a6cff;color:white;border:none;border-radius:4px;cursor:pointer;">▼ DOWN</button>
                </div>
                <input type="range" id="ig-gun-posY-slider" min="0.6" max="2" step="0.05" value="1.55" style="width:100%;accent-color:#00ffcc;cursor:pointer;margin-top:4px;">
            </div>
            <button id="ig-gun-reset" style="width:100%;padding:8px;margin-top:10px;font-weight:bold;background:#334155;color:white;border:none;border-radius:6px;cursor:pointer;font-size:12px;">RESET GUN</button>
            <button id="ig-player-reset" style="width:100%;padding:8px;margin-top:6px;font-weight:bold;background:#334155;color:white;border:none;border-radius:6px;cursor:pointer;font-size:12px;">RESET PLAYER (SIZE + ROTATE)</button>
            <button id="ig-parts-reset" style="width:100%;padding:8px;margin-top:6px;font-weight:bold;background:#334155;color:white;border:none;border-radius:6px;cursor:pointer;font-size:12px;">RESET PARTS</button>
            <button id="ig-gun-done" style="width:100%;padding:10px;margin-top:6px;font-weight:bold;background:#ffc400;color:#111;border:none;border-radius:6px;cursor:pointer;font-size:14px;">DONE</button>
        `;
        document.body.appendChild(panel);
        const bind = (id, fn) => { const el = document.getElementById(id); if (el) el.addEventListener('click', fn); };
        const bindSlider = (id, fn) => { const el = document.getElementById(id); if (el) el.addEventListener('input', () => fn(el.value)); };
        bind('ig-gun-rotX-minus', () => setInGameGunRotX(inGameGunRotX - 5));
        bind('ig-gun-rotX-plus', () => setInGameGunRotX(inGameGunRotX + 5));
        bind('ig-gun-rotY-minus', () => setInGameGunRotY(inGameGunRotY - 5));
        bind('ig-gun-rotY-plus', () => setInGameGunRotY(inGameGunRotY + 5));
        bind('ig-gun-posX-minus', () => setInGameGunPosX(inGameGunPosX - 0.05));
        bind('ig-gun-posX-plus', () => setInGameGunPosX(inGameGunPosX + 0.05));
        bind('ig-gun-posZ-minus', () => setInGameGunPosZ(inGameGunPosZ - 0.05));
        bind('ig-gun-posZ-plus', () => setInGameGunPosZ(inGameGunPosZ + 0.05));
        bindSlider('ig-gun-posZ-slider', (v) => setInGameGunPosZ(v));
        bind('ig-gun-posY-up', () => setInGameGunPosY(inGameGunPosY + 0.05));
        bind('ig-gun-posY-down', () => setInGameGunPosY(inGameGunPosY - 0.05));
        bindSlider('ig-gun-rotX-slider', (v) => setInGameGunRotX(v));
        bindSlider('ig-gun-rotY-slider', (v) => setInGameGunRotY(v));
        bindSlider('ig-gun-posX-slider', (v) => setInGameGunPosX(v));
        bindSlider('ig-gun-posY-slider', (v) => setInGameGunPosY(v));
        bind('ig-gun-reset', () => resetInGameGun());
        bind('ig-player-reset', () => resetInGamePlayer());
        bind('ig-parts-reset', () => resetInGameParts());
        bind('ig-player-size-minus', () => setInGamePlayerSize(inGamePlayerSize - 0.05));
        bind('ig-player-size-plus', () => setInGamePlayerSize(inGamePlayerSize + 0.05));
        bindSlider('ig-player-size-slider', (v) => setInGamePlayerSize(v));
        bind('ig-player-rotate-left', () => setInGamePlayerRotate(inGamePlayerRotate - 15));
        bind('ig-player-rotate-right', () => setInGamePlayerRotate(inGamePlayerRotate + 15));
        bind('ig-player-flip', () => setInGamePlayerRotate(inGamePlayerRotate === 180 ? 0 : 180));
        bindSlider('ig-player-rotate-slider', (v) => setInGamePlayerRotate(v));
        // 💪 Pushup height — slider + LOWER/HIGHER buttons.
        bind('ig-pushup-height-minus', () => setInGamePushupHeight(inGamePushupHeight - 0.05));
        bind('ig-pushup-height-plus', () => setInGamePushupHeight(inGamePushupHeight + 0.05));
        bindSlider('ig-pushup-height-slider', (v) => setInGamePushupHeight(v));
        document.querySelectorAll('.ig-custom-part-input').forEach((input) => {
            input.addEventListener('input', (e) => { updateInGamePartProperty(e.target.dataset.part, e.target.dataset.prop, e.target.value); });
        });
        bind('ig-gun-close', () => closeInGameGunEditor());
        bind('ig-gun-done', () => closeInGameGunEditor());
    }
    syncInGameGunEditor();
    syncInGamePlayerEditor();
    syncInGamePartsEditor();
    panel.style.display = 'block';
    try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) {}
}

function lobbyToast(msg) {
    const t = document.getElementById('lobby-toast');
    if (t) t.textContent = msg;
}

// 🔒 Modification options sirf is Gmail se Google login par:
// technowarrior924@gmail.com — FPS-3D(123) naam wala system hata diya.
// Guest naam se ab mod nahi milta; sirf is Google account se login par
// customize options, drag/resize aur in-game G editor khulte hain.
const MOD_ONLY_EMAIL = 'technowarrior924@gmail.com';
let currentGoogleEmail = '';
let currentGoogleUid = '';
function isModEmail() {
    try { return String(currentGoogleEmail || '').trim().toLowerCase() === MOD_ONLY_EMAIL; } catch (e) { return false; }
}
// 🏠 ANYMAYS panel (lobby card) — G se hide/show, SIRF mod Gmail ke liye.
// - Guest: panel hamesha dikhe (Google login + naam ke liye).
// - Mod Gmail: panel default chhupa, G dabao to dikhe, dobara G to chhupe.
// - Dusri Gmail: panel hamesha chhupa (hata do).
let lobbyCardVisible = false; // mod ke liye default: chhupa hua
function restoreLobbyCard() {
    const card = document.getElementById('lobby-card');
    if (!card) return;
    if (currentGoogleEmail) {
        // Google login (koi bhi Gmail) — mod ko G toggle, dusri ko hamesha chhupa.
        card.style.display = isModEmail() ? (lobbyCardVisible ? '' : 'none') : 'none';
    } else {
        // Guest — panel normal dikhe.
        card.style.display = '';
    }
}
function toggleLobbyCard() {
    if (!isModEmail()) return; // sirf mod Gmail — dusri Gmail/guest par G kuch nahi karega
    if (skinEditorOpen || inventoryOpen || storeOpen || friendsOpen) return; // skin/inventory/store/friends khula ho to G na chale
    lobbyCardVisible = !lobbyCardVisible;
    restoreLobbyCard();
}
function currentLobbyName() {
    const guestInput = document.getElementById('player-name-input');
    if (guestInput) return guestInput.value;
    const googleInput = document.getElementById('google-custom-name');
    if (googleInput) return googleInput.value;
    return (typeof playerName !== 'undefined') ? playerName : '';
}
function applyLobbyModVisibility() {
    const show = isModEmail();
    const wrap = document.getElementById('lobby-mod-sections');
    if (wrap) wrap.style.display = show ? 'block' : 'none';
    // SKINS har player ke liye hai (sirf mod ke liye nahi) — button
    // hamesha dikhega, aur editor naam badalne par band nahi hoga.
    const skinsBtn = document.querySelector('.lobby-menu-btn[data-menu="SKINS"]');
    if (skinsBtn) skinsBtn.style.display = '';
    // 🖱️ Drag & drop / sizing sirf mod ke liye — baaki players
    // ko drag handles, resize grips aur COPY/RESET buttons na dikhen.
    document.querySelectorAll('.lobby-drag-handle').forEach((el) => { el.style.display = show ? '' : 'none'; });
    document.querySelectorAll('.lobby-resize-handle').forEach((el) => { el.style.display = show ? '' : 'none'; });
    const copyBtn = document.getElementById('lobby-copy-layout-btn');
    if (copyBtn) copyBtn.style.display = show ? '' : 'none';
    const resetBtn = document.getElementById('lobby-reset-layout-btn');
    if (resetBtn) resetBtn.style.display = show ? '' : 'none';
    // 🌍 W.W.P — sirf admin ko dikhe.
    const wwpPanel = document.getElementById('wwp-panel');
    if (wwpPanel) wwpPanel.style.display = show ? '' : 'none';
    // Drag/resize grips chhupne par title ka cursor bhi normal karo.
    const titleEl = document.getElementById('lobby-title');
    if (titleEl) titleEl.style.cursor = show ? 'move' : 'default';
    const cardHeader = document.getElementById('lobby-header');
    if (cardHeader) cardHeader.style.cursor = show ? 'move' : 'default';
    // PFP ke saath player ka naam bhi update karo — naam type karte hi live.
    try { updatePFPName(); } catch (e) {}
    // Character ke upar wala naam bhi live update karo.
    try { updateLobbyCharName(); } catch (e) {}
    // 🏠 ANYMAYS panel: guest ko dikhe, mod ko G se, dusri Gmail ko kabhi nahi.
    try { restoreLobbyCard(); } catch (e) {}
}
// Lobby layout (drag/resize) sirf mod Gmail par — baaki players
// ke liye lobby fixed rehti hai (baked default layout dikhta hai).
function isLobbyLayoutMod() {
    try { return isModEmail(); } catch (e) { return false; }
}

// 🖼️ PFP (profile picture) — LOG OUT ke upar wala square. Har player
// (sirf mod nahi) apni PFP laga sakta hai. Click karo to image
// chuno; 128x128 par chhoti karke per-account save hoti hai.
let currentPFP = '';
function pfpKey() { return (typeof skinAccountId !== 'undefined' && skinAccountId) ? ('pointerx_pfp_' + skinAccountId) : 'pointerx_pfp_v1'; }
function applyPFP(dataUrl) {
    currentPFP = dataUrl || '';
    if (typeof document === 'undefined') return;
    const box = document.getElementById('lobby-pfp-box');
    if (!box) return;
    const img = box.querySelector('.lobby-pfp-img');
    const ph = box.querySelector('.lobby-pfp-placeholder');
    if (img) { img.src = dataUrl || ''; img.style.display = dataUrl ? 'block' : 'none'; }
    if (ph) ph.style.display = dataUrl ? 'none' : 'flex';
}
function loadPFP() {
    try {
        const raw = localStorage.getItem(pfpKey());
        applyPFP(raw || '');
    } catch (e) { applyPFP(''); }
}
// PFP ke saath player ka naam — jo naam wo khud likhe (guest input ya
// Google custom name). Naam type karte hi live badalta hai.
function updatePFPName() {
    if (typeof document === 'undefined') return;
    const el = document.querySelector('#lobby-pfp-box .lobby-pfp-name');
    if (!el) return;
    let n = '';
    try { n = currentLobbyName(); } catch (e) { n = (typeof playerName !== 'undefined') ? playerName : ''; }
    el.textContent = n || '';
}
// ✏️ Lobby character ke upar naam — pencil se naam badlo.
// Har player apna naam badal sakta hai: guest naam ya Google custom naam.
// Naam badalne se mod gate nahi badalta (gate sirf Gmail se hai).
function updateLobbyCharName() {
    if (typeof document === 'undefined') return;
    updateNamePencil();
    const el = document.getElementById('lobby-char-name-text');
    if (!el) return;
    let n = '';
    try { n = currentLobbyName(); } catch (e) { n = (typeof playerName !== 'undefined') ? playerName : ''; }
    // ✅ Ready ho to naam ke saath check, warna cross.
    el.textContent = (n || 'Player') + (myReady ? ' ✅' : ' ❌');
}
// ✏️ Pencil sirf tab dikhe jab naam change available ho:
// Google — pehli dafa FREE, phir Store se khareeda hua credit;
// credit khatam hote hi gayab, buy karte hi wapas. Guest — hamesha free.
function updateNamePencil() {
    try {
        const p = document.getElementById('lobby-char-name-edit');
        if (p) p.style.display = canChangeName() ? '' : 'none';
    } catch (e) {}
}
function startLobbyCharNameEdit() {
    const wrap = document.getElementById('lobby-char-name');
    const textEl = document.getElementById('lobby-char-name-text');
    const pencil = document.getElementById('lobby-char-name-edit');
    if (!wrap || !textEl) return;
    // Pehle se edit ho raha ho to dobara na kholo.
    if (wrap.querySelector('.lobby-char-name-input')) return;
    // 💎 Name Change — Google account par pehli dafa FREE, phir Store se 14 💎.
    // Credit nahi hai to edit na kholo, Store kholo.
    if (isGoogleAccount() && !canChangeName()) {
        try { if (typeof lobbyToast === 'function') lobbyToast('No name changes left! Buy a Name Change from the Store for 14 💎, then change your name with the pencil.'); } catch (e) {}
        try { openStore(); } catch (e) {}
        return;
    }
    const cur = currentLobbyName() || '';
    const inp = document.createElement('input');
    inp.className = 'lobby-char-name-input';
    inp.type = 'text';
    inp.value = cur;
    inp.maxLength = 24;
    inp.style.cssText = 'width:120px;background:#111;color:#fff;border:1px solid #00ffcc;border-radius:6px;padding:3px 6px;font-size:14px;font-weight:bold;text-align:center;outline:none;';
    textEl.style.display = 'none';
    if (pencil) pencil.style.display = 'none';
    wrap.insertBefore(inp, textEl);
    inp.focus();
    try { inp.select(); } catch (e) {}
    let done = false;
    const finish = (saveIt) => {
        if (done) return; done = true;
        const v = saveIt ? (inp.value.trim() || cur || 'Player') : cur;
        if (saveIt && v !== cur) {
            // 💎 Naam tabhi badle jab credit ho (Google par). Credit nahi to
            // naam mat badlo — Store kholo. Guest par credit nahi lagta.
            if (isGoogleAccount() && !consumeNameChangeCredit()) {
                try { if (typeof lobbyToast === 'function') lobbyToast('No name changes left! Buy a Name Change from the Store for 14 💎.'); } catch (e) {}
                inp.remove();
                textEl.style.display = '';
                updateNamePencil(); // credit nahi — pencil chhupa rahe.
                try { openStore(); } catch (e) {}
                return;
            }
            // Guest input ya Google custom name update karo + save karo.
            const guestInput = document.getElementById('player-name-input');
            const googleInput = document.getElementById('google-custom-name');
            if (guestInput) {
                guestInput.value = v;
                try { localStorage.setItem('pointerx_guest_name', v); } catch (e) {}
            } else if (googleInput) {
                googleInput.value = v;
                try { if (currentGoogleUid) localStorage.setItem('pointerx_user_' + currentGoogleUid, v); } catch (e) {}
            }
            // 🌍 W.W.P — naya naam server ko bhi bhejo (list me update ho).
            try { sendMyProfileToServer(); } catch (e) {}
            // Bache hue name changes batao (Google par).
            if (isGoogleAccount()) {
                const left = nameChangeCredits();
                try { if (typeof lobbyToast === 'function') lobbyToast(left > 0 ? `Name changed! ✅ (${left} name changes left)` : 'Name changed! ✅ (Next time buy a Name Change from the Store for 14 💎)'); } catch (e) {}
            }
        }
        inp.remove();
        textEl.style.display = '';
        updateNamePencil(); // credit bacha hai to pencil dikhe, warna gayab.
        try { updateLobbyCharName(); } catch (e) {}
        try { updatePFPName(); } catch (e) {}
        try { applyLobbyModVisibility(); } catch (e) {}
    };
    inp.addEventListener('keydown', (e) => {
        e.stopPropagation();
        if (e.key === 'Enter') finish(true);
        else if (e.key === 'Escape') finish(false);
    });
    inp.addEventListener('blur', () => finish(true));
    // Input par mousedown se label drag na ho (mod ke liye).
    inp.addEventListener('mousedown', (e) => { e.stopPropagation(); });
    inp.addEventListener('touchstart', (e) => { e.stopPropagation(); });
}
// 💎 NAME CHANGE — Google account par pehli dafa FREE (ek bar), uske baad
// Store se 14 diamonds me kharidna hota hai (1 khareed = 1 name change).
// Per-account save (skinAccountId) — har Google account ki apni FREE + tokens.
// Guest par credit system nahi hai (guest naam free badal sakta hai).
const NAME_CHANGE_PRICE_DIAMONDS = 14;
function nameChangeFreeKey() { return (typeof skinAccountId !== 'undefined' && skinAccountId) ? ('pointerx_namechange_free_' + skinAccountId) : 'pointerx_namechange_free_v1'; }
function nameChangeTokensKey() { return (typeof skinAccountId !== 'undefined' && skinAccountId) ? ('pointerx_namechange_tokens_' + skinAccountId) : 'pointerx_namechange_tokens_v1'; }
function isGoogleAccount() {
    try { return !!(typeof currentGoogleEmail !== 'undefined' && currentGoogleEmail); } catch (e) { return false; }
}
function nameChangeFreeUsed() {
    try { return localStorage.getItem(nameChangeFreeKey()) === '1'; } catch (e) { return false; }
}
function nameChangeTokens() {
    try { const n = parseInt(localStorage.getItem(nameChangeTokensKey()), 10); return (isNaN(n) || n < 0) ? 0 : n; } catch (e) { return 0; }
}
function nameChangeCredits() {
    if (!isGoogleAccount()) return 0; // guest par credit system nahi hai.
    return (nameChangeFreeUsed() ? 0 : 1) + nameChangeTokens();
}
function canChangeName() {
    if (!isGoogleAccount()) return true; // guest — hamesha badal sakta hai.
    return nameChangeCredits() > 0;
}
function consumeNameChangeCredit() {
    if (!isGoogleAccount()) return true; // guest — credit nahi lagta.
    try {
        if (!nameChangeFreeUsed()) { localStorage.setItem(nameChangeFreeKey(), '1'); return true; }
        const t = nameChangeTokens();
        if (t > 0) { localStorage.setItem(nameChangeTokensKey(), String(t - 1)); return true; }
    } catch (e) {}
    return false;
}
function buyNameChange() {
    if (!isGoogleAccount()) {
        try { if (typeof lobbyToast === 'function') lobbyToast('Name Change is only for Google accounts. Log in with Google.'); } catch (e) {}
        return false;
    }
    if (totalDiamonds < NAME_CHANGE_PRICE_DIAMONDS) {
        try { if (typeof lobbyToast === 'function') lobbyToast(`Not enough diamonds! Name Change needs 14 💎 (you have ${totalDiamonds}). Level up to earn diamonds.`); } catch (e) {}
        return false;
    }
    totalDiamonds -= NAME_CHANGE_PRICE_DIAMONDS;
    try { localStorage.setItem(nameChangeTokensKey(), String(nameChangeTokens() + 1)); } catch (e) {}
    saveXP();
    updateLevelDisplay();
    try { if (typeof lobbyToast === 'function') lobbyToast(`✅ Name Change bought! (14 💎) Now change your name with the pencil ✏️.`); } catch (e) {}
    try { renderStorePanel(); } catch (e) {}
    try { updateNamePencil(); } catch (e) {} // pencil wapas dikhao (ab credit hai).
    return true;
}
function handlePFPUpload(file) {
    if (!file || !file.type || file.type.indexOf('image/') !== 0) {
        try { if (typeof lobbyToast === 'function') lobbyToast('Choose an image file only (JPG/PNG).'); } catch (e) {}
        return;
    }
    try {
        const reader = new FileReader();
        reader.onload = () => {
            const img = new Image();
            img.onload = () => {
                try {
                    // Square crop (cover) + 128x128 — taake localStorage me jagah kam le.
                    const size = 128;
                    const canvas = document.createElement('canvas');
                    canvas.width = size; canvas.height = size;
                    const ctx = canvas.getContext('2d');
                    const side = Math.min(img.width, img.height);
                    const sx = (img.width - side) / 2;
                    const sy = (img.height - side) / 2;
                    ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
                    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
                    try { localStorage.setItem(pfpKey(), dataUrl); } catch (e) {}
                    applyPFP(dataUrl);
                    // 🌍 W.W.P — nayi PFP server ko bhi bhejo (list update ho).
                    try { sendMyProfileToServer(); } catch (e) {}
                    try { if (typeof lobbyToast === 'function') lobbyToast('PFP set!'); } catch (e) {}
                } catch (e) {}
            };
            img.onerror = () => { try { if (typeof lobbyToast === 'function') lobbyToast('Image not recognized — try again.'); } catch (e) {} };
            img.src = reader.result;
        };
        reader.readAsDataURL(file);
    } catch (e) {}
}

// 🖱️ LOBBY DRAG & DROP — Jimmy khud lobby ke panels ki position set kar sake.
// Har panel ki position localStorage me save hoti hai (pointerx_lobby_pos_<key>).
// COPY LAYOUT se positions copy karke bhej do — main unhe file me default kar dunga.
const LOBBY_PANEL_KEYS = ['card', 'title', 'friends', 'inventory', 'store', 'skins', 'inspect', 'playsettings'];
// Left panel ka container hata diya — uski har cheez ab alag item hai.
// Right panel bhi hata diya — HOW TO PLAY + PRIVATE/JOIN/PLAY SETTINGS
// ab alag items hain (neeche LOBBY_ITEM_KEYS me).
const LOBBY_ITEM_KEYS = ['playercard','menu_HUB','menu_STORE','menu_SERVERS','menu_QUESTS','menu_FRIENDS','menu_INVENTORY','menu_EDITOR','menu_SKINS','copy_layout','reset_layout','logout','pfp','play','ready','private','join','play_settings','charname','wwp'];
// 🎨 Jimmy ki layout — COPY LAYOUT se bheji hui positions, file me default.
// Agar browser me koi saved position nahi hai, to ye use hoti hai.
// (Jimmy ne 2026-11-09 ko bheji — 4th layout: card (459,264, 564 wide),
// COPY LAYOUT + LOG OUT top-right, PFP (282,11, 66 tall), baaki waisa hi.)
const DEFAULT_LOBBY_LAYOUT = {
    card: { left: 1350, top: 178, width: 250 },
    title: { left: 731, top: 0, width: 291 },
    item_playercard: { left: 0, top: 0, height: 224, width: 379 },
    item_menu_HUB: { left: 14, top: 232, height: 46, width: 221 },
    item_menu_STORE: { left: 12, top: 286, height: 43, width: 224 },
    item_menu_SERVERS: { left: 12, top: 332, height: 35, width: 170 },
    item_menu_QUESTS: { left: 14, top: 371, height: 35, width: 170 },
    item_menu_FRIENDS: { left: 15, top: 412, height: 35, width: 170 },
    item_menu_INVENTORY: { left: 17, top: 452, height: 35, width: 170 },
    item_menu_EDITOR: { left: 19, top: 530, height: 43, width: 118 },
    item_menu_SKINS: { left: 16, top: 492, height: 35, width: 170 },
    item_copy_layout: { left: 1489, top: 110, height: 53, width: 111 },
    item_reset_layout: { left: 1430, top: 701, height: 28, width: 170 },
    item_logout: { left: 1490, top: 73, height: 35, width: 110 },
    item_pfp: { left: 1520, top: 7, height: 66, width: 80 },
    item_play: { left: 4, top: 587, height: 65, width: 201 },
    item_ready: { left: 210, top: 599, height: 125, width: 137 },
    item_private: { left: 101, top: 656, height: 32, width: 102 },
    item_join: { left: 3, top: 656, height: 32, width: 101 },
    item_play_settings: { left: 0, top: 693, height: 28, width: 205 },
    item_charname: { left: 715, top: 171, height: 36, width: 200 },
    item_wwp: { left: 1080, top: 19, height: 126, width: 282 },
    friends: { left: 288, top: 1, width: 1021, height: 704 },
    inventory: { left: 299, top: 10, width: 984, height: 711 },
    store: { left: 348, top: 12, width: 983, height: 709 },
    skins: { left: 1280, top: 0, width: 309, height: 721 },
    inspect: { left: 270, top: 23, width: 1054, height: 670 },
    playsettings: { left: 350, top: 40, width: 560, height: 620 }
};
function getLobbyPanelPos(key) {
    try {
        const raw = localStorage.getItem('pointerx_lobby_pos_' + key);
        if (raw) {
            const p = JSON.parse(raw);
            if (typeof p.left === 'number' && typeof p.top === 'number') return p;
        }
    } catch (e) {}
    // Koi saved position nahi — baked default use karo (agar hai).
    const d = DEFAULT_LOBBY_LAYOUT[key];
    if (d && typeof d.left === 'number' && typeof d.top === 'number') return { ...d };
    return null;
}

// 🎨 LOBBY PANEL THEME — saare lobby panels (FRIENDS/STORE/QUESTS/...)
// ek hi realistic "store tab" jaisi dikhen: dark glass, sunehri kinari,
// upar gold strip, gehra shadow — aur beech me khulen (center-on-open).
// Saved position ho (admin ne drag ki ho) to wahi jeet-ti hai; warna
// screen ke beech me khulta hai. RESET LAYOUT dabao to sab beech me ayen.
function getCenteredPanelPos(key, w, h) {
    try {
        const raw = localStorage.getItem('pointerx_lobby_pos_' + key);
        if (raw) {
            const p = JSON.parse(raw);
            if (typeof p.left === 'number' && typeof p.top === 'number') return { left: p.left, top: p.top, width: p.width || w, height: p.height || h };
        }
    } catch (e) {}
    const vw = (typeof window !== 'undefined' && window.innerWidth) || 1600;
    const vh = (typeof window !== 'undefined' && window.innerHeight) || 900;
    return { left: Math.max(0, Math.round((vw - w) / 2)), top: Math.max(0, Math.round((vh - h) / 2)), width: w, height: h };
}
function themeLobbyPanel(panel) {
    if (!panel) return;
    try {
        if (panel.classList && panel.classList.add) panel.classList.add('px-panel');
        panel.style.background = 'linear-gradient(180deg, rgba(20,26,58,0.98) 0%, rgba(8,12,32,0.98) 100%)';
        panel.style.border = '1px solid rgba(255,215,0,0.45)';
        panel.style.borderRadius = '16px';
        panel.style.boxShadow = 'inset 0 3px 0 rgba(255,215,0,0.9), 0 24px 60px rgba(0,0,0,0.65), 0 0 0 1px rgba(255,255,255,0.05)';
        // Header (drag handle) sunehra, close button gold-outline.
        const handle = panel.querySelector ? panel.querySelector('[id$="-drag-handle"]') : null;
        if (handle) handle.style.color = '#ffd700';
        const closeBtn = panel.querySelector ? panel.querySelector('[id$="-close-btn"]') : null;
        if (closeBtn) { closeBtn.style.background = 'rgba(255,215,0,0.12)'; closeBtn.style.border = '1px solid rgba(255,215,0,0.5)'; closeBtn.style.color = '#ffd700'; closeBtn.style.borderRadius = '8px'; }
    } catch (e) {}
}
// 🌑 Panel ke peeche lobby halki dim ho — asli store tab jaisa modal feel.
function showPanelBackdrop() {
    try {
        const overlay = document.getElementById('name-overlay');
        if (!overlay) return;
        let bd = document.getElementById('px-panel-backdrop');
        if (!bd) {
            bd = document.createElement('div');
            bd.id = 'px-panel-backdrop';
            bd.style.cssText = 'position:absolute;inset:0;background:radial-gradient(ellipse at center, rgba(0,0,0,0.25) 0%, rgba(0,0,0,0.65) 100%);z-index:15;pointer-events:none;';
            overlay.appendChild(bd);
        }
        bd.style.display = 'block';
    } catch (e) {}
}
function hidePanelBackdrop() {
    try { const bd = document.getElementById('px-panel-backdrop'); if (bd) bd.style.display = 'none'; } catch (e) {}
}

function saveLobbyPanelPos(key, left, top, height, width, fontSize) {
    try {
        const obj = { left: Math.round(left), top: Math.round(top) };
        if (height) obj.height = Math.round(height);
        if (width) obj.width = Math.round(width);
        if (fontSize) obj.fontSize = Math.round(fontSize);
        localStorage.setItem('pointerx_lobby_pos_' + key, JSON.stringify(obj));
    } catch (e) {}
}
function clearLobbyPanelPos() {
    LOBBY_PANEL_KEYS.forEach((k) => { try { localStorage.removeItem('pointerx_lobby_pos_' + k); } catch (e) {} });
    LOBBY_ITEM_KEYS.forEach((k) => { try { localStorage.removeItem('pointerx_lobby_pos_item_' + k); } catch (e) {} });
    try { localStorage.removeItem('pointerx_lobby_pos_left'); } catch (e) {}
    // 👥 Side character ki saved settings bhi clear (default wapas).
    try {
        localStorage.removeItem('pointerx_lobby_side_size');
        localStorage.removeItem('pointerx_lobby_side_turn');
        for (let i = 0; i < 6; i++) localStorage.removeItem('pointerx_lobby_side_' + i);
    } catch (e) {}
    sideCharSize = DEFAULT_SIDE_CHAR_SIZE;
    sideCharTurn = DEFAULT_SIDE_CHAR_TURN;
}
function lobbyLayoutJSON() {
    const out = {};
    LOBBY_PANEL_KEYS.forEach((k) => { const p = getLobbyPanelPos(k); if (p) out[k] = p; });
    LOBBY_ITEM_KEYS.forEach((k) => { const p = getLobbyPanelPos('item_' + k); if (p) out['item_' + k] = p; });
    return JSON.stringify(out);
}
function makeLobbyPanelDraggable(el, key, handle) {
    if (!el || !handle) return;
    let dragging = false, offX = 0, offY = 0;
    const start = (cx, cy) => {
        // Sirf mod drag kar sakta hai.
        if (!isLobbyLayoutMod()) return;
        dragging = true;
        const r = el.getBoundingClientRect();
        offX = cx - r.left;
        offY = cy - r.top;
        // Floating panel banao: bottom/right hatao, height fix karo.
        el.style.bottom = 'auto';
        el.style.right = 'auto';
        if (key !== 'title') el.style.height = r.height + 'px';
        el.style.transform = 'none';
    };
    const move = (cx, cy) => {
        if (!dragging) return;
        let nx = cx - offX, ny = cy - offY;
        nx = Math.max(0, Math.min(window.innerWidth - el.offsetWidth, nx));
        ny = Math.max(0, Math.min(window.innerHeight - 30, ny));
        el.style.left = nx + 'px';
        el.style.top = ny + 'px';
    };
    const end = () => {
        if (!dragging) return;
        dragging = false;
        saveLobbyPanelPos(key, el.offsetLeft, el.offsetTop, key === 'title' ? 0 : el.offsetHeight, key === 'title' ? 0 : el.offsetWidth, 0);
    };
    handle.addEventListener('mousedown', (e) => { start(e.clientX, e.clientY); e.preventDefault(); });
    window.addEventListener('mousemove', (e) => move(e.clientX, e.clientY));
    window.addEventListener('mouseup', end);
    handle.addEventListener('touchstart', (e) => { const t = e.touches[0]; start(t.clientX, t.clientY); }, { passive: true });
    window.addEventListener('touchmove', (e) => { const t = e.touches[0]; move(t.clientX, t.clientY); }, { passive: true });
    window.addEventListener('touchend', end);
}

// 📏 LOBBY RESIZE — ↘ grip se panel ki size badlo (width/height).
// Title ki size = font size. Size bhi position ke saath save hoti hai.
function makeLobbyPanelResizable(el, key, handle) {
    if (!el || !handle) return;
    const isTitle = key === 'title';
    let resizing = false, startX = 0, startY = 0, startW = 0, startH = 0, startFS = 42;
    const start = (cx, cy) => {
        // Sirf mod resize kar sakta hai.
        if (!isLobbyLayoutMod()) return;
        resizing = true;
        startX = cx; startY = cy;
        const r = el.getBoundingClientRect();
        startW = r.width; startH = r.height;
        try { startFS = parseFloat(window.getComputedStyle(el).fontSize) || 42; } catch (e) { startFS = 42; }
        // Floating banao taake width/height set ho sake.
        el.style.bottom = 'auto';
        el.style.right = 'auto';
        if (!isTitle) { el.style.height = r.height + 'px'; el.style.width = r.width + 'px'; }
        el.style.transform = 'none';
    };
    const move = (cx, cy) => {
        if (!resizing) return;
        const dx = cx - startX, dy = cy - startY;
        if (isTitle) {
            // 🖼️ Logo title: resize = image ki width (aspect ratio same rehti hai).
            const logoImg = el.querySelector('#lobby-logo-img');
            if (logoImg) {
                const w = Math.max(120, Math.min(800, startW + dx));
                logoImg.style.width = w + 'px';
                el.style.width = w + 'px';
            } else {
                // Fallback: purana text title (font size).
                const fs = Math.max(20, Math.min(90, startFS + (dx + dy) * 0.15));
                el.style.fontSize = fs + 'px';
            }
        } else {
            // ⚠️ FIX: min height 120px thi — menu button sirf ~40px ka hota
            // hai, is liye resize shuru karte hi wo ek dum 120px ho jata
            // tha (bada), aur chhota kabhi nahi hota tha. Ab min size
            // chhoti hai taake halka sa drag = halka sa change.
            const w = Math.max(80, Math.min(window.innerWidth - el.offsetLeft - 10, startW + dx));
            const h = Math.max(24, Math.min(window.innerHeight - el.offsetTop - 10, startH + dy));
            el.style.width = w + 'px';
            el.style.height = h + 'px';
        }
    };
    const end = () => {
        if (!resizing) return;
        resizing = false;
        if (isTitle) {
            // 🖼️ Logo title: width save karo (fontSize nahi).
            const logoImg = el.querySelector('#lobby-logo-img');
            if (logoImg) {
                saveLobbyPanelPos('title', el.offsetLeft, el.offsetTop, 0, parseFloat(logoImg.style.width) || 291, 0);
            } else {
                saveLobbyPanelPos('title', el.offsetLeft, el.offsetTop, 0, 0, parseFloat(el.style.fontSize) || 42);
            }
        } else {
            saveLobbyPanelPos(key, el.offsetLeft, el.offsetTop, el.offsetHeight, el.offsetWidth, 0);
        }
    };
    handle.addEventListener('mousedown', (e) => { start(e.clientX, e.clientY); e.preventDefault(); e.stopPropagation(); });
    window.addEventListener('mousemove', (e) => move(e.clientX, e.clientY));
    window.addEventListener('mouseup', end);
    handle.addEventListener('touchstart', (e) => { const t = e.touches[0]; start(t.clientX, t.clientY); e.stopPropagation(); }, { passive: true });
    window.addEventListener('touchmove', (e) => { const t = e.touches[0]; move(t.clientX, t.clientY); }, { passive: true });
    window.addEventListener('touchend', end);
}

// 🖱️ LOBBY ITEM DRAG — left panel ki har cheez (player card, har menu
// button, COPY/RESET/LOG OUT) alag se draggable hai. Button par click
// aur drag ka farq: 6px se kam move = click (button kaam karega),
// zyada move = drag (button ka click dab jayega).
function makeLobbyItemDraggable(el, key) {
    if (!el) return;
    let down = false, dragging = false, startX = 0, startY = 0, offX = 0, offY = 0;
    // Click suppressor — drag ke baad wala click roko. Ye listener
    // button ke click handler se PEHLE register hota hai, is liye
    // stopImmediatePropagation se menu action nahi chalta.
    el.addEventListener('click', (e) => {
        if (el._lobbyDragged) {
            el._lobbyDragged = false;
            e.preventDefault();
            e.stopImmediatePropagation();
        }
    });
    const isResizeGrip = (e) => e.target && e.target.closest && e.target.closest('.lobby-resize-handle');
    // 🌍 W.W.P search bar jaisi input par click karo to drag NAHI —
    // input me type karna hai (focus + typing chahiye).
    const isFormField = (e) => e.target && e.target.closest && e.target.closest('input, textarea, select');
    el.addEventListener('mousedown', (e) => {
        if (isResizeGrip(e)) return;
        if (isFormField(e)) return;
        // Sirf mod drag kar sakta hai.
        if (!isLobbyLayoutMod()) return;
        down = true; dragging = false;
        startX = e.clientX; startY = e.clientY;
        const r = el.getBoundingClientRect();
        offX = e.clientX - r.left; offY = e.clientY - r.top;
        e.preventDefault();
    });
    window.addEventListener('mousemove', (e) => {
        if (!down) return;
        if (!dragging && Math.hypot(e.clientX - startX, e.clientY - startY) > 6) dragging = true;
        if (!dragging) return;
        let nx = e.clientX - offX, ny = e.clientY - offY;
        nx = Math.max(0, Math.min(window.innerWidth - el.offsetWidth, nx));
        ny = Math.max(0, Math.min(window.innerHeight - 30, ny));
        el.style.left = nx + 'px';
        el.style.top = ny + 'px';
    });
    window.addEventListener('mouseup', () => {
        if (!down) return;
        down = false;
        if (dragging) {
            dragging = false;
            el._lobbyDragged = true;
            saveLobbyPanelPos('item_' + key, el.offsetLeft, el.offsetTop, el.offsetHeight, el.offsetWidth, 0);
        }
    });
    el.addEventListener('touchstart', (e) => {
        if (isResizeGrip(e)) return;
        if (isFormField(e)) return;
        // Sirf mod drag kar sakta hai.
        if (!isLobbyLayoutMod()) return;
        const t = e.touches[0];
        down = true; dragging = false;
        startX = t.clientX; startY = t.clientY;
        const r = el.getBoundingClientRect();
        offX = t.clientX - r.left; offY = t.clientY - r.top;
    }, { passive: true });
    window.addEventListener('touchmove', (e) => {
        if (!down) return;
        const t = e.touches[0];
        if (!dragging && Math.hypot(t.clientX - startX, t.clientY - startY) > 6) dragging = true;
        if (!dragging) return;
        let nx = t.clientX - offX, ny = t.clientY - offY;
        nx = Math.max(0, Math.min(window.innerWidth - el.offsetWidth, nx));
        ny = Math.max(0, Math.min(window.innerHeight - 30, ny));
        el.style.left = nx + 'px';
        el.style.top = ny + 'px';
    }, { passive: true });
    window.addEventListener('touchend', () => {
        if (!down) return;
        down = false;
        if (dragging) {
            dragging = false;
            el._lobbyDragged = true;
            saveLobbyPanelPos('item_' + key, el.offsetLeft, el.offsetTop, el.offsetHeight, el.offsetWidth, 0);
        }
    });
}

// Left items ki default layout — jin items ki koi saved position nahi,
// unhe pehle jaisi column me stack karo (16px se shuru, 8px gap).
// Saved position wale items apni jagah par lagte hain.
function layoutLobbyLeftItems() {
    let y = 16;
    const gap = 8;
    document.querySelectorAll('[data-lobby-item]').forEach((el) => {
        const key = el.dataset.lobbyItem;
        if (!key) return;
        const saved = getLobbyPanelPos('item_' + key);
        if (saved) {
            el.style.left = saved.left + 'px';
            el.style.top = saved.top + 'px';
            if (saved.width) el.style.width = saved.width + 'px';
            if (saved.height) el.style.height = saved.height + 'px';
            if (saved.fontSize) el.style.fontSize = saved.fontSize + 'px';
        } else {
            el.style.left = '16px';
            el.style.top = y + 'px';
            y += (el.offsetHeight || 40) + gap;
        }
    });
}

function buildLobbyHTML(opts) {
    // Lobby khulte hi XP fresh load karo (account ke hisaab se).
    try { loadXP(); } catch (e) {}
    const name = opts.defaultName || 'ANYMAYS';
    const emailLine = opts.email ? `<div style="font-size:12px;color:#aaa;margin-bottom:10px;">Logged in as: ${opts.email}</div>` : '';
    const googleTop = opts.mode === 'guest'
        ? `<button id="google-login-btn" style="width:100%;padding:10px;font-size:14px;font-weight:bold;background:#4285F4;color:white;border:none;border-radius:6px;cursor:pointer;margin-bottom:10px;">Continue with Google</button>`
        : `<button id="prompt-logout-btn" style="width:100%;padding:8px;font-size:12px;background:#ff3333;color:white;border:none;border-radius:6px;cursor:pointer;margin-top:8px;">LOG OUT</button>`;
    const nameInput = opts.mode === 'guest'
        ? `<input type="text" id="player-name-input" placeholder="Enter your name..." value="${name}" style="width:100%;box-sizing:border-box;padding:10px;font-size:14px;text-align:center;background:#111;color:white;border:1px solid #444;border-radius:6px;outline:none;">`
        : `<input type="text" id="google-custom-name" value="${name}" style="width:100%;box-sizing:border-box;padding:10px;font-size:14px;text-align:center;background:#111;color:white;border:1px solid #444;border-radius:6px;outline:none;">`;
    // PLAY button panel se bahar — alag lobby item (drag + resize).
    // Position saved/default se (layoutLobbyLeftItems bhi apply karta hai).
    const playPos = getLobbyPanelPos('item_play');
    const playStyle = playPos
        ? `left:${playPos.left}px;top:${playPos.top}px;width:${playPos.width || 200}px;height:${playPos.height || 56}px;`
        : 'left:700px;top:700px;width:200px;height:56px;';
    const playBtn = opts.mode === 'guest'
        ? `<button id="join-btn" class="lobby-item" data-lobby-item="play" style="position:absolute;${playStyle}padding:14px;font-size:24px;font-weight:900;background:linear-gradient(180deg,#ffbe2e 0%,#f7b813 50%,#eda911 100%);border:3px solid #7a5200;border-radius:6px;cursor:move;transform:skewX(-9deg);box-shadow:0 4px 0 rgba(0,0,0,0.35);z-index:3;user-select:none;"><span class="play-label-text" style="display:inline-block;transform:skewX(9deg);font-style:italic;color:#fff;text-shadow:-1px -1px 0 #5a3a00,1px -1px 0 #5a3a00,-1px 1px 0 #5a3a00,1px 1px 0 #5a3a00,0 2px 2px rgba(0,0,0,0.45);">PLAY</span><span class="lobby-resize-handle" data-panel="play" style="position:absolute;right:4px;bottom:2px;font-size:11px;color:rgba(0,0,0,0.5);cursor:nwse-resize;">↘</span></button>`
        : `<button id="start-google-game" class="lobby-item" data-lobby-item="play" style="position:absolute;${playStyle}padding:14px;font-size:24px;font-weight:900;background:linear-gradient(180deg,#ffbe2e 0%,#f7b813 50%,#eda911 100%);border:3px solid #7a5200;border-radius:6px;cursor:move;transform:skewX(-9deg);box-shadow:0 4px 0 rgba(0,0,0,0.35);z-index:3;user-select:none;"><span class="play-label-text" style="display:inline-block;transform:skewX(9deg);font-style:italic;color:#fff;text-shadow:-1px -1px 0 #5a3a00,1px -1px 0 #5a3a00,-1px 1px 0 #5a3a00,1px 1px 0 #5a3a00,0 2px 2px rgba(0,0,0,0.45);">PLAY</span><span class="lobby-resize-handle" data-panel="play" style="position:absolute;right:4px;bottom:2px;font-size:11px;color:rgba(0,0,0,0.5);cursor:nwse-resize;">↘</span></button>`;
    // ✅ READY button — PLAY ke bagal me (lobby item, drag + resize).
    // Dabao to ready, dobara dabao to STOP (un-ready) — toggle chalta rahega.
    const readyPos = getLobbyPanelPos('item_ready');
    const readyStyle = readyPos
        ? `left:${readyPos.left}px;top:${readyPos.top}px;width:${readyPos.width || 200}px;height:${readyPos.height || 56}px;`
        : 'left:300px;top:604px;width:200px;height:70px;';
    const readyBtn = `<button id="lobby-ready-btn" class="lobby-item" data-lobby-item="ready" style="position:absolute;${readyStyle}padding:10px;font-size:18px;font-weight:900;background:linear-gradient(180deg,#4a86ff,#2a6cff);color:#fff;border:2px solid rgba(0,0,0,0.35);border-radius:8px;cursor:move;box-shadow:0 4px 0 #1a4dbb,0 6px 10px rgba(0,0,0,0.3);z-index:3;user-select:none;">✅ READY<span class="lobby-resize-handle" data-panel="ready" style="position:absolute;right:4px;bottom:2px;font-size:11px;color:rgba(255,255,255,0.6);cursor:nwse-resize;">↘</span></button>`;
    
    const lvlInfo = levelFromXP(totalXP);
    const lvlPct = Math.min(100, Math.round((lvlInfo.xpIntoLevel / lvlInfo.xpNeeded) * 100));
    // 🖱️ Drag & drop: saved positions (agar Jimmy ne panels move kiye hon).
    const titlePos = getLobbyPanelPos('title');
    const cardPos = getLobbyPanelPos('card');
    // Screenshot jaisa level panel: dark blue card, level badge (dark box
    // me number + sunehra "lvl"), XP numbers, sunehra progress bar,
    // neeche coins + diamonds (do panels).
    const levelHtml = `
        <div style="margin-top:10px;background:#1e2a5e;border-radius:8px;padding:10px;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span style="background:#0a1230;border-radius:6px;padding:3px 8px;font-weight:900;"><span id="lobby-level-num" style="color:#fff;font-size:18px;">${lvlInfo.level}</span> <span style="color:#ffc400;font-size:15px;font-style:italic;">lvl</span></span>
            <span id="lobby-xp-text" style="color:#fff;font-size:14px;font-weight:bold;">${lvlInfo.xpIntoLevel} / ${lvlInfo.xpNeeded}</span>
          </div>
          <div style="margin-top:8px;height:14px;background:#0a1230;border-radius:7px;overflow:hidden;">
            <div id="lobby-xp-fill" style="height:100%;width:${lvlPct}%;background:linear-gradient(90deg,#ffc400,#ff9900);border-radius:7px;transition:width 0.5s;"></div>
          </div>
        </div>
        <div style="display:flex;gap:8px;margin-top:8px;">
          <div style="flex:1;background:#1e2a5e;border-radius:8px;padding:8px;display:flex;align-items:center;justify-content:center;gap:6px;">
            <span style="width:22px;height:22px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#ffe066,#f5a623 60%,#b88600);border:2px solid #ffcc00;display:inline-flex;align-items:center;justify-content:center;color:#7a5200;font-size:13px;font-weight:900;">$</span>
            <span id="lobby-coins-num" style="color:#fff;font-size:16px;font-weight:bold;">${totalCoins}</span>
          </div>
          <div style="flex:1;background:#1e2a5e;border-radius:8px;padding:8px;display:flex;align-items:center;justify-content:center;gap:6px;">
            <span style="width:18px;height:18px;background:linear-gradient(135deg,#7dd3fc,#0284c7);transform:rotate(45deg);border-radius:3px;display:inline-block;box-shadow:0 0 6px rgba(56,189,248,0.7);"></span>
            <span id="lobby-diamonds-num" style="color:#fff;font-size:16px;font-weight:bold;">${totalDiamonds}</span>
          </div>
        </div>
        <div style="font-size:10px;color:#888;margin-top:6px;">🏆 <span id="lobby-total-kills">${totalLifetimeKills}</span> KILLS • Kill = 100 XP • Death = 10 XP</div>`;
    // Left panel ka container hata diya — har menu button ab alag item hai
    // (drag + resize, click-vs-drag threshold se button bhi kaam karta hai).
    // MAP EDITOR hata diya (Jimmy) — lobby menu me EDITOR nahi hai.
    const menu = ['HUB','STORE','SERVERS','QUESTS','FRIENDS','INVENTORY','SKINS'].map((m) => {
        // 🎨 Realistic 3D buttons — gradient + neeche shadow (kinara) + halki border.
        const active = m === 'HUB' ? 'background:linear-gradient(180deg,#ffbe2e,#eda911);color:#1a1200;border:1px solid #7a5200;box-shadow:0 4px 0 #7a5200,0 6px 10px rgba(0,0,0,0.3);' : 'background:linear-gradient(180deg,rgba(255,215,0,0.14),rgba(255,215,0,0.04));color:#ffe9a8;border:1px solid rgba(255,215,0,0.35);box-shadow:0 4px 0 rgba(0,0,0,0.4),0 6px 10px rgba(0,0,0,0.25);'; // 🎨 Gold theme.
        // 👥 FRIENDS — pending friend requests ka count badge (0 ho to chhupa).
        const badge = m === 'FRIENDS' ? '<span id="friends-req-badge" style="display:none;float:right;background:#ff4444;color:#fff;font-size:11px;font-weight:900;border-radius:10px;padding:1px 7px;margin-left:6px;">0</span>' : '';
        return `<button class="lobby-menu-btn lobby-item" data-lobby-item="menu_${m}" data-menu="${m}" style="position:absolute;left:16px;top:16px;width:170px;padding:10px;text-align:left;font-weight:bold;border:none;border-radius:6px;cursor:move;${active}">${m}${badge}<span class="lobby-resize-handle" data-panel="menu_${m}" style="position:absolute;right:4px;bottom:2px;font-size:11px;color:rgba(255,255,255,0.5);cursor:nwse-resize;">↘</span></button>`;
    }).join('');

    const logoutItem = opts.mode === 'google'
        ? `<button id="prompt-logout-btn" class="lobby-item" data-lobby-item="logout" style="position:absolute;left:16px;top:16px;width:170px;padding:8px;font-size:12px;background:linear-gradient(180deg,#ff5c5c,#ff3333);color:white;border:none;border-radius:6px;cursor:move;box-shadow:0 3px 0 #b91c1c;">LOG OUT<span class="lobby-resize-handle" data-panel="logout" style="position:absolute;right:4px;bottom:2px;font-size:11px;color:rgba(255,255,255,0.6);cursor:nwse-resize;">↘</span></button>`
        : '';

    const partLabels = { 
        head: 'HEAD', 
        body: 'BODY', 
        leftArm: 'LEFT ARM', 
        rightArm: 'RIGHT ARM', 
        leftLeg: 'LEFT LEG', 
        rightLeg: 'RIGHT LEG',
        leftElbow: 'LEFT ELBOW (BEND)',
        rightElbow: 'RIGHT ELBOW (BEND)',
        leftKnee: 'LEFT KNEE (BEND)',
        rightKnee: 'RIGHT KNEE (BEND)'
    };
    
    let advancedPartsHtml = '';
    partNames.forEach(pKey => {
        const cfg = lobbyCustomParts[pKey];
        const isElbow = pKey === 'leftElbow' || pKey === 'rightElbow' || pKey === 'leftKnee' || pKey === 'rightKnee'; // joint: elbow ya knee, sirf RotX/RotY
        
        advancedPartsHtml += `
            <div style="background:rgba(255,255,255,0.04); padding:8px; border-radius:6px; margin-top:8px;">
                <div style="font-size:12px; font-weight:bold; color:${isElbow ? '#ffaa00' : '#00ffcc'}; margin-bottom:4px;">${partLabels[pKey]}</div>
                
                ${!isElbow ? `
                <div style="font-size:10px; color:#aaa;">Scale: <span id="val-${pKey}-scale">${cfg.scale.toFixed(2)}</span></div>
                <input type="range" class="custom-part-input" data-part="${pKey}" data-prop="scale" min="0.3" max="2.0" step="0.05" value="${cfg.scale}" style="width:100%; accent-color:#00ffcc;">
                ` : ''}

                <div style="display:flex; gap:4px; margin-top:4px;">
                    <div style="flex:1;">
                        <div style="font-size:9px; color:#aaa;">Rot X: <span id="val-${pKey}-rotX">${cfg.rotX.toFixed(2)}</span></div>
                        <input type="range" class="custom-part-input" data-part="${pKey}" data-prop="rotX" min="-3.14" max="3.14" step="0.1" value="${cfg.rotX}" style="width:100%; accent-color:#ffaa00;">
                    </div>
                    <div style="flex:1;">
                        <div style="font-size:9px; color:#aaa;">Rot Y: <span id="val-${pKey}-rotY">${cfg.rotY.toFixed(2)}</span></div>
                        <input type="range" class="custom-part-input" data-part="${pKey}" data-prop="rotY" min="-3.14" max="3.14" step="0.1" value="${cfg.rotY}" style="width:100%; accent-color:#ffaa00;">
                    </div>
                </div>

                ${!isElbow ? `
                <div style="display:flex; gap:4px; margin-top:4px;">
                    <div style="flex:1;">
                        <div style="font-size:9px; color:#aaa;">Rot Z: <span id="val-${pKey}-rotZ">${cfg.rotZ.toFixed(2)}</span></div>
                        <input type="range" class="custom-part-input" data-part="${pKey}" data-prop="rotZ" min="-3.14" max="3.14" step="0.1" value="${cfg.rotZ}" style="width:100%; accent-color:#ffaa00;">
                    </div>
                    <div style="flex:1;">
                        <div style="font-size:9px; color:#aaa;">Pos Y: <span id="val-${pKey}-posY">${cfg.posY.toFixed(2)}</span></div>
                        <input type="range" class="custom-part-input" data-part="${pKey}" data-prop="posY" min="-1.0" max="1.0" step="0.05" value="${cfg.posY}" style="width:100%; accent-color:#ff3333;">
                    </div>
                </div>
                ` : ''}
            </div>
        `;
    });

    return `
    <style id="px-lobby-theme">
        #lobby-logo-img { filter: drop-shadow(0 0 14px rgba(255,215,0,0.45)); }
        .lobby-menu-btn:hover { filter: brightness(1.18); }
        .px-panel::-webkit-scrollbar { width: 10px; }
        .px-panel::-webkit-scrollbar-thumb { background: rgba(255,215,0,0.35); border-radius: 5px; }
    </style>
    <div id="px-lobby-vignette" style="position:absolute;inset:0;pointer-events:none;z-index:1;background:radial-gradient(ellipse at center, transparent 52%, rgba(0,0,0,0.42) 100%), linear-gradient(180deg, rgba(0,0,0,0.18) 0%, transparent 18%, transparent 82%, rgba(0,0,0,0.35) 100%);"></div>
    <div id="lobby-title" style="position:absolute;${titlePos ? `left:${titlePos.left}px;top:${titlePos.top}px;` : 'top:18px;left:50%;transform:translateX(-50%);'}z-index:2;cursor:move;user-select:none;line-height:0;" title="Drag to change the logo position"><img id="lobby-logo-img" src="logo.png" alt="POINTER X" draggable="false" style="width:${titlePos && titlePos.width ? titlePos.width : 291}px;height:auto;display:block;"><span class="lobby-resize-handle" data-panel="title" style="position:absolute;right:2px;bottom:2px;font-size:16px;color:#fff;text-shadow:1px 1px #000;cursor:nwse-resize;line-height:1;" title="Drag this to resize the logo">↘</span></div>
    
    <!-- Left panel HATA diya — uski har cheez ab alag item hai (drag + resize). -->
    <div class="lobby-item" data-lobby-item="playercard" id="lobby-player-card" style="position:absolute;left:16px;top:16px;width:170px;background:rgba(255,255,255,0.08);padding:12px;border-radius:8px;cursor:move;user-select:none;z-index:3;">
        <div style="font-size:18px;font-weight:bold;word-break:break-word;">${name}</div>
        <div style="font-size:12px;color:#00ffcc;">POINTER X PLAYER</div>
        <div style="font-size:12px;color:#ffd700;font-weight:bold;">ID: <span id="lobby-my-id">#-----</span></div>
        <div id="my-location-line" style="font-size:12px;color:#7dd3fc;font-weight:bold;margin-top:2px;">📍 Location: not allowed</div>
        ${emailLine}
        ${levelHtml}
        <span class="lobby-resize-handle" data-panel="playercard" style="position:absolute;right:4px;bottom:2px;font-size:11px;color:rgba(255,255,255,0.5);cursor:nwse-resize;">↘</span>
    </div>
    ${menu}
    <button id="lobby-copy-layout-btn" class="lobby-item" data-lobby-item="copy_layout" style="position:absolute;left:16px;top:16px;width:170px;padding:8px;font-weight:bold;background:linear-gradient(180deg,#4a86ff,#2a6cff);color:white;border:none;border-radius:6px;cursor:move;font-size:11px;box-shadow:0 3px 0 #1a4dbb;">📋 COPY LAYOUT<span class="lobby-resize-handle" data-panel="copy_layout" style="position:absolute;right:4px;bottom:2px;font-size:11px;color:rgba(255,255,255,0.6);cursor:nwse-resize;">↘</span></button>
    <button id="lobby-reset-layout-btn" class="lobby-item" data-lobby-item="reset_layout" style="position:absolute;left:16px;top:16px;width:170px;padding:8px;font-weight:bold;background:linear-gradient(180deg,#475569,#334155);color:white;border:none;border-radius:6px;cursor:move;font-size:11px;box-shadow:0 3px 0 #1e293b;">↺ RESET LAYOUT<span class="lobby-resize-handle" data-panel="reset_layout" style="position:absolute;right:4px;bottom:2px;font-size:11px;color:rgba(255,255,255,0.6);cursor:nwse-resize;">↘</span></button>
    ${logoutItem}
    <!-- 🖼️ PFP square — LOG OUT ke upar. Har player apni PFP laga sakta hai (FPS-only nahi). -->
    <div class="lobby-item" data-lobby-item="pfp" id="lobby-pfp-box" style="position:absolute;left:1430px;top:0px;width:80px;height:80px;background:rgba(255,255,255,0.08);border:2px dashed rgba(255,255,255,0.35);border-radius:10px;cursor:pointer;user-select:none;z-index:3;overflow:hidden;" title="Set PFP — click here">
        <img class="lobby-pfp-img" style="display:none;width:100%;height:100%;object-fit:cover;border-radius:8px;" alt="">
        <div class="lobby-pfp-placeholder" style="display:flex;width:100%;height:100%;flex-direction:column;align-items:center;justify-content:center;color:rgba(255,255,255,0.6);">
            <span style="font-size:26px;line-height:1;">+</span>
            <span style="font-size:10px;font-weight:bold;">PFP</span>
        </div>
        <!-- Player ka naam — PFP ke neeche caption (LOG OUT upar se bilkul neeche hai, is liye naam box ke andar hi hai). -->
        <div class="lobby-pfp-name" style="position:absolute;left:0;right:0;bottom:0;background:rgba(0,0,0,0.65);color:#fff;font-size:10px;font-weight:bold;text-align:center;padding:2px 3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;z-index:1;"></div>
        <span class="lobby-resize-handle" data-panel="pfp" style="position:absolute;right:3px;bottom:1px;font-size:11px;color:rgba(255,255,255,0.6);cursor:nwse-resize;z-index:2;">↘</span>
        <input type="file" id="lobby-pfp-input" accept="image/*" style="display:none;">
    </div>

    <!-- ✏️ Lobby character ke upar naam + pencil — har player apna naam yahan se badal sakta hai (guest ya Google custom name). Drag sirf mod kar sakta hai. -->
    <div class="lobby-item" data-lobby-item="charname" id="lobby-char-name" style="position:absolute;left:700px;top:150px;width:200px;height:36px;display:flex;align-items:center;justify-content:center;gap:6px;cursor:move;user-select:none;z-index:3;padding:2px 10px;box-sizing:border-box;">
        <span id="lobby-char-name-text" style="color:#fff;font-size:15px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:150px;text-shadow:0 1px 3px rgba(0,0,0,0.85);">${name}</span>
        <button id="lobby-char-name-edit" title="Change name" style="background:transparent;border:none;color:#00ffcc;font-size:15px;cursor:pointer;padding:0;line-height:1;flex-shrink:0;">✏️</button>
    </div>

    <!-- 🌍 W.W.P — WORLD WIDE PLAYERS (sirf admin: technowarrior924@gmail.com).
         Drag + resize (lobby item), search bar, online players ki list
         (naam, #ID, profile, PFP). Mobile par chhupa (neeche mobile CSS). -->
    <div class="lobby-item" data-lobby-item="wwp" id="wwp-panel" style="position:absolute;left:1000px;top:120px;width:340px;height:400px;background:rgba(0,0,0,0.88);border:2px solid #00d2ff;border-radius:12px;cursor:move;user-select:none;z-index:3;display:flex;flex-direction:column;overflow:hidden;box-sizing:border-box;">
        <div style="padding:10px 12px;background:#062a33;border-bottom:1px solid #00d2ff;display:flex;justify-content:space-between;align-items:center;flex-shrink:0;gap:6px;">
            <div style="font-size:15px;font-weight:900;color:#00d2ff;letter-spacing:1px;">🌍 W.W.P</div>
            <div style="font-size:10px;color:#aaa;">WORLD WIDE PLAYERS</div>
            <span id="wwp-status" style="font-size:10px;font-weight:bold;color:#00ff88;">● LIVE</span>
            <span id="wwp-count" style="background:#00d2ff;color:#062a33;font-size:12px;font-weight:900;border-radius:10px;padding:2px 8px;">0</span>
        </div>
        <div style="padding:8px 10px 0;flex-shrink:0;">
            <input id="wwp-search" type="text" placeholder="🔍 Search name ya #ID..." style="width:100%;box-sizing:border-box;padding:8px;font-size:13px;background:#111;color:white;border:1px solid #444;border-radius:6px;outline:none;">
        </div>
        <div id="wwp-list" style="flex:1;min-height:0;overflow-y:scroll;padding:0 10px 10px;scrollbar-width:thin;scrollbar-color:#00d2ff rgba(255,255,255,0.08);"></div>
        <span class="lobby-resize-handle" data-panel="wwp" style="position:absolute;right:4px;bottom:2px;font-size:11px;color:rgba(255,255,255,0.6);cursor:nwse-resize;">↘</span>
    </div>

    <!-- ▶️ PLAY button — panel se bahar, alag lobby item (drag + resize). -->
    ${playBtn}
    ${readyBtn}

    <!-- 🌟 Draggable & Minimizable Anyways Panel -->
    <div id="lobby-card" style="position:absolute; ${cardPos ? `left:${cardPos.left}px;top:${cardPos.top}px;${cardPos.height ? `height:${cardPos.height}px;` : ''}` : 'left: calc(50% - 170px); bottom: 20px;'} background:rgba(0,0,0,0.92); border: 2px solid #222; border-radius:12px; width:${cardPos && cardPos.width ? cardPos.width : 340}px; max-width:92vw; z-index:10; box-shadow: 0 10px 25px rgba(0,0,0,0.7);">
        
        <div id="lobby-header" style="padding: 12px 16px; background: #111; border-top-left-radius: 10px; border-top-right-radius: 10px; display: flex; justify-content: space-between; align-items: center; cursor: move; user-select: none;">
            <div style="font-size: 18px; font-weight: 900; color: #fff; letter-spacing: 1px;">ANYMAYS</div>
            <div style="display:flex;gap:6px;align-items:center;">
              <button class="lobby-resize-handle" data-panel="card" style="background: #222; color: #fff; border: 1px solid #444; width: 28px; height: 28px; border-radius: 4px; font-weight: bold; cursor: nwse-resize; display: flex; align-items: center; justify-content: center;" title="Resize">↘</button>
              <button id="lobby-minimize-btn" style="background: #222; color: #fff; border: 1px solid #444; width: 28px; height: 28px; border-radius: 4px; font-weight: bold; cursor: pointer; display: flex; align-items: center; justify-content: center;" title="Minimize / Expand">-</button>
            </div>
        </div>

        <div id="lobby-body" style="padding: 16px; max-height: calc(85vh - 55px); overflow-y: auto; text-align: center;">
            <div style="font-size: 18px; font-weight: bold; margin-bottom: 8px; color: #00ffcc;">${name}</div>
            ${opts.mode === 'guest' ? googleTop : ''}
            ${nameInput}

            <div id="lobby-mod-sections">
            <hr style="border:0; border-top:1px solid #333; margin:12px 0;">
            <div style="font-size:12px; font-weight:bold; color:#00d2ff; text-align:left; margin-bottom:4px;">GUN EDITOR (LEFT / RIGHT / UP / DOWN / SIZE)</div>
            <div style="text-align:left;">
              <div style="font-size:11px;color:#00ffcc; margin-bottom: 2px;">GUN LEFT / RIGHT: <span id="lobby-gun-x-value">${lobbyGunX.toFixed(2)}</span> &nbsp;<span style="color:#aaa;">(- = left, + = right)</span></div>
              <input type="range" id="lobby-gun-x-slider" min="-0.6" max="0.6" step="0.05" value="${lobbyGunX}" style="width:100%;accent-color:#00ffcc;cursor:pointer;">
            </div>
            <div style="margin-top:8px; text-align:left;">
              <div style="font-size:11px;color:#00ffcc; margin-bottom: 2px;">GUN UP / DOWN: <span id="lobby-gun-y-value">${lobbyGunY.toFixed(2)}</span> &nbsp;<span style="color:#aaa;">(less = down, more = up)</span></div>
              <input type="range" id="lobby-gun-y-slider" min="0.6" max="1.35" step="0.05" value="${lobbyGunY}" style="width:100%;accent-color:#00ffcc;cursor:pointer;">
            </div>
            <div style="margin-top:8px; text-align:left;">
              <div style="font-size:11px;color:#00ffcc; margin-bottom: 2px;">GUN Z POS: <span id="lobby-gun-z-value">${lobbyGunZ.toFixed(2)}</span> &nbsp;<span style="color:#aaa;">(less = back, more = toward camera)</span></div>
              <input type="range" id="lobby-gun-z-slider" min="0.3" max="1" step="0.05" value="${lobbyGunZ}" style="width:100%;accent-color:#00ffcc;cursor:pointer;">
            </div>
            <div style="margin-top:8px; text-align:left;">
              <div style="font-size:11px;color:#00ffcc; margin-bottom: 2px;">GUN SIZE: <span id="lobby-gun-size-value">${lobbyGunScale.toFixed(2)}</span></div>
              <input type="range" id="lobby-gun-size-slider" min="0.5" max="2" step="0.05" value="${lobbyGunScale}" style="width:100%;accent-color:#00ffcc;cursor:pointer;">
            </div>
            <button id="lobby-gun-reset" style="width:100%;padding:8px;margin-top:8px;font-weight:bold;background:#334155;color:white;border:none;border-radius:6px;cursor:pointer;font-size:12px;">RESET GUN</button>

            <hr style="border:0; border-top:1px solid #333; margin:12px 0;">
            <div style="font-size:12px; font-weight:bold; color:#00ffcc; text-align:left; margin-bottom:4px;">CROUCH POSE (SITTING POSITION)</div>
            <div style="font-size:11px;color:#aaa;text-align:left;margin-bottom:6px;">Press SIT PREVIEW, then use the sliders to make the sitting pose. This pose will apply on Shift in game.</div>
            <button id="lobby-crouch-preview-btn" style="width:100%;padding:8px;font-weight:bold;background:#2a6cff;color:white;border:none;border-radius:6px;cursor:pointer;font-size:12px;">${lobbyCrouchPreview ? 'STAND UP (CLOSE PREVIEW)' : 'SIT PREVIEW (SEE IT SITTING)'}</button>
            <div style="margin-top:8px; text-align:left;">
              <div style="font-size:11px;color:#00ffcc; margin-bottom: 2px;">HIP BEND: <span id="lobby-crouch-hip-value">${crouchHip.toFixed(2)}</span> &nbsp;<span style="color:#aaa;">(thigh forward)</span></div>
              <input type="range" id="lobby-crouch-hip-slider" min="0" max="1.2" step="0.05" value="${crouchHip}" style="width:100%;accent-color:#00ffcc;cursor:pointer;">
            </div>
            <div style="margin-top:8px; text-align:left;">
              <div style="font-size:11px;color:#00ffcc; margin-bottom: 2px;">KNEE BEND: <span id="lobby-crouch-knee-value">${crouchKnee.toFixed(2)}</span> &nbsp;<span style="color:#aaa;">(below the knee)</span></div>
              <input type="range" id="lobby-crouch-knee-slider" min="0" max="2" step="0.05" value="${crouchKnee}" style="width:100%;accent-color:#00ffcc;cursor:pointer;">
            </div>
            <div style="margin-top:8px; text-align:left;">
              <div style="font-size:11px;color:#00ffcc; margin-bottom: 2px;">BODY DROP: <span id="lobby-crouch-drop-value">${crouchDrop.toFixed(2)}</span> &nbsp;<span style="color:#aaa;">(how low — more = feet inside, less = feet in the air)</span></div>
              <input type="range" id="lobby-crouch-drop-slider" min="0" max="0.3" step="0.01" value="${crouchDrop}" style="width:100%;accent-color:#00ffcc;cursor:pointer;">
            </div>
            <button id="lobby-crouch-reset" style="width:100%;padding:8px;margin-top:8px;font-weight:bold;background:#334155;color:white;border:none;border-radius:6px;cursor:pointer;font-size:12px;">RESET CROUCH POSE</button>
            
            <div style="margin-top:10px; text-align: left;">
              <div style="font-size:11px;color:#00ffcc; margin-bottom: 2px;">PLAYER SIZE: <span id="lobby-size-value">${lobbyPlayerSize.toFixed(2)}</span></div>
              <input type="range" id="lobby-size-slider" min="0.3" max="1" step="0.05" value="${lobbyPlayerSize}" style="width:100%;accent-color:#00ffcc;cursor:pointer;">
            </div>

            <div style="margin-top:8px; text-align: left;">
              <div style="font-size:11px;color:#00ffcc; margin-bottom: 2px;">PLAYER ROTATE: <span id="lobby-rotate-value">${lobbyPlayerRotate.toFixed(0)}°</span></div>
              <input type="range" id="lobby-rotate-slider" min="-180" max="180" step="5" value="${lobbyPlayerRotate}" style="width:100%;accent-color:#00ffcc;cursor:pointer;">
              <div style="display:flex;gap:6px;margin-top:6px;">
                <button id="lobby-rotate-left" style="flex:1;padding:6px;font-weight:bold;background:#2a6cff;color:white;border:none;border-radius:4px;cursor:pointer;font-size:11px;">◀ LEFT</button>
                <button id="lobby-rotate-right" style="flex:1;padding:6px;font-weight:bold;background:#2a6cff;color:white;border:none;border-radius:4px;cursor:pointer;font-size:11px;">RIGHT ▶</button>
                <button id="lobby-flip" style="flex:1;padding:6px;font-weight:bold;background:#ffaa00;color:#111;border:none;border-radius:4px;cursor:pointer;font-size:11px;">FLIP</button>
              </div>
            </div>

            <hr style="border:0; border-top:1px solid #333; margin:12px 0;">
            <div style="font-size:12px; font-weight:bold; color:#00d2ff; text-align:left; margin-bottom:4px;">SIDE CHARACTER (JOINED FRIEND)</div>
            <div style="font-size:11px;color:#aaa;text-align:left;margin-bottom:6px;">Friend lobby character — stands at the side. Only the admin can change it. You can also grab and drag the character, or use the sliders below.</div>
            <div style="margin-top:8px; text-align: left;">
              <div style="font-size:11px;color:#00ffcc; margin-bottom: 2px;">SIDE SIZE: <span id="lobby-side-size-value">${sideCharSize.toFixed(2)}</span></div>
              <input type="range" id="lobby-side-size-slider" min="0.3" max="1" step="0.05" value="${sideCharSize}" style="width:100%;accent-color:#00ffcc;cursor:pointer;">
            </div>
            <div style="margin-top:8px; text-align: left;">
              <div style="font-size:11px;color:#00ffcc; margin-bottom: 2px;">SIDE TURN: <span id="lobby-side-turn-value">${sideCharTurn.toFixed(2)}</span> &nbsp;<span style="color:#aaa;">(turn toward center — 0 = straight toward camera)</span></div>
              <input type="range" id="lobby-side-turn-slider" min="-1.5" max="1.5" step="0.05" value="${sideCharTurn}" style="width:100%;accent-color:#00ffcc;cursor:pointer;">
            </div>
            <button id="lobby-side-copy-layout" style="width:100%;padding:8px;margin-top:8px;font-weight:bold;background:#00d2ff;color:#04263b;border:none;border-radius:6px;cursor:pointer;font-size:12px;">📋 COPY SIDE LAYOUT</button>
            <button id="lobby-side-reset" style="width:100%;padding:8px;margin-top:6px;font-weight:bold;background:#334155;color:white;border:none;border-radius:6px;cursor:pointer;font-size:12px;">RESET SIDE CHARACTER</button>

            <hr style="border:0; border-top:1px solid #333; margin:12px 0;">
            <div style="font-size:12px; font-weight:bold; color:#ffc400; text-align:left; margin-bottom:4px;">ADVANCED PARTS EDITOR (SCALE / ROT / POS & ELBOWS)</div>
            ${advancedPartsHtml}
            </div>

            <div id="lobby-toast" style="min-height:16px;font-size:12px;color:#00ffcc;margin-top:6px;"></div>
        </div>
    </div>

    <!-- Right panel HATA diya — HOW TO PLAY instructions bhi hata di. -->
    <!-- PRIVATE / JOIN / PLAY SETTINGS ab alag items hain (drag + resize, -->
    <!-- mod ke liye). Inka click abhi bhi kuch nahi karta (pehle -->
    <!-- bhi nahi karta tha) — sirf drag/resize + position save hoti hai. -->
    <button id="lobby-private-btn" class="lobby-item" data-lobby-item="private" style="position:absolute;left:1375px;top:212px;width:209px;padding:12px;font-weight:bold;background:linear-gradient(180deg,#4a86ff,#2a6cff);color:white;border:none;border-radius:6px;cursor:move;z-index:3;box-shadow:0 3px 0 #1a4dbb;">PRIVATE<span class="lobby-resize-handle" data-panel="private" style="position:absolute;right:4px;bottom:2px;font-size:11px;color:rgba(255,255,255,0.6);cursor:nwse-resize;">↘</span></button>
    <button id="lobby-join-btn" class="lobby-item" data-lobby-item="join" style="position:absolute;left:1375px;top:270px;width:209px;padding:12px;font-weight:bold;background:linear-gradient(180deg,#4a86ff,#2a6cff);color:white;border:none;border-radius:6px;cursor:move;z-index:3;box-shadow:0 3px 0 #1a4dbb;">JOIN<span class="lobby-resize-handle" data-panel="join" style="position:absolute;right:4px;bottom:2px;font-size:11px;color:rgba(255,255,255,0.6);cursor:nwse-resize;">↘</span></button>
    <button id="lobby-play-settings-btn" class="lobby-item" data-lobby-item="play_settings" style="position:absolute;left:1375px;top:328px;width:209px;padding:12px;font-weight:bold;background:linear-gradient(180deg,#475569,#334155);color:white;border:none;border-radius:6px;cursor:move;z-index:3;box-shadow:0 3px 0 #1e293b;">PLAY SETTINGS<span class="lobby-resize-handle" data-panel="play_settings" style="position:absolute;right:4px;bottom:2px;font-size:11px;color:rgba(255,255,255,0.6);cursor:nwse-resize;">↘</span></button>`;
}

function setupLobbyMenus() {
    const card = document.getElementById('lobby-card');
    const header = document.getElementById('lobby-header');
    const minimizeBtn = document.getElementById('lobby-minimize-btn');
    const bodyContent = document.getElementById('lobby-body');

    // 🔒 Mod sections sirf mod Gmail par dikhen — naam type karte
    // hi live update, aur lobby khulte hi pehli baar bhi apply ho.
    // 🏠 Lobby har baar khule to mod ka panel chhupa start ho (G se khole).
    lobbyCardVisible = false;
    const _guestNameInput = document.getElementById('player-name-input');
    if (_guestNameInput) _guestNameInput.addEventListener('input', applyLobbyModVisibility);
    const _googleNameInput = document.getElementById('google-custom-name');
    if (_googleNameInput) _googleNameInput.addEventListener('input', applyLobbyModVisibility);
    applyLobbyModVisibility();

    // Left items ki layout — pehle ye chalao (click suppressor menu
    // handler se pehle register hona chahiye, warna drag ke baad bhi
    // button ka click chal jayega).
    try { layoutLobbyLeftItems(); } catch (e) {}
    try {
        document.querySelectorAll('[data-lobby-item]').forEach((el) => {
            const k = el.dataset.lobbyItem;
            if (!k) return;
            makeLobbyItemDraggable(el, k);
            const rz = el.querySelector('.lobby-resize-handle');
            if (rz) makeLobbyPanelResizable(el, 'item_' + k, rz);
        });
    } catch (e) {}

    // ✅ READY button — dabao to ready, dobara dabao to STOP (toggle).
    // (Drag ka click-suppressor pehle register ho chuka hai — drag ke baad toggle nahi chalega.)
    const readyBtn = document.getElementById('lobby-ready-btn');
    if (readyBtn) readyBtn.addEventListener('click', () => { toggleReady(); });
    try { updateReadyButton(); updatePlayButtonsDisabled(); } catch (e) {}

    // 🖼️ PFP upload — box par click (drag nahi) to file picker khule.
    // Ye har player ke liye hai (FPS-only nahi). Click suppressor pehle
    // register ho chuka hai, is liye drag ke baad picker nahi khulta.
    try {
        const pfpBox = document.getElementById('lobby-pfp-box');
        const pfpInput = document.getElementById('lobby-pfp-input');
        if (pfpBox && pfpInput) {
            pfpBox.addEventListener('click', () => { pfpInput.click(); });
            pfpInput.addEventListener('change', () => {
                if (pfpInput.files && pfpInput.files[0]) handlePFPUpload(pfpInput.files[0]);
                pfpInput.value = '';
            });
        }
        loadPFP();
    } catch (e) {}

    // 🌍 W.W.P — search bar + list render + apni profile server ko bhejo.
    // Lobby me socket connected rakho (EXIT ke baad disconnect hota hai) —
    // taake online players ki list live rahe. (Pehli load par socket waise
    // bhi connected hota hai — ye sirf EXIT ke baad wali state wapas lata hai.)
    try {
        const wwpSearch = document.getElementById('wwp-search');
        if (wwpSearch) wwpSearch.addEventListener('input', () => { wwpSearchText = wwpSearch.value || ''; renderWWPList(); });
        updateMyIdDisplay();
        // 🌍 W.W.P — pehle local backup se list dikhao (server list aate hi merge hogi).
        refreshWWPFromBackup();
        renderWWPList();
        // 👑 Ban/Disable ka status reload par bhi yaad rakho — PLAY pehle se disabled rahe.
        try { loadAccountStatus(); } catch (e) {}
        try { updatePlayButtonsDisabled(); } catch (e) {}
        // 👑 Ban/Disable ho to socket dobara connect mat karo (server phir kick karega).
        if (socket && typeof socket.connect === 'function' && socket.disconnected && !amBanned && !amDisabled) socket.connect();
        if (!amBanned && !amDisabled) sendMyProfileToServer();
        // 📍 Location — game khulte hi Allow/Decline poochho (ek dafa per account).
        try { maybeAskLocation(); } catch (e) {}
        // 👑 Ban/Disable ka banner lobby me dikhao (agar pehle se set hai).
        try { if (amBanned || amDisabled) showAccountStatusBanner(); } catch (e) {}
    } catch (e) {}

    // ✏️ Character ke upar naam — pencil se naam badlo (har player ke liye).
    // Click handler label par hai (pencil par nahi) taake drag ke baad
    // wala click suppressor (jo pehle register hua) ise rok sake.
    try {
        const charNameEl = document.getElementById('lobby-char-name');
        if (charNameEl) {
            charNameEl.addEventListener('click', (e) => {
                if (e.target && e.target.closest && e.target.closest('#lobby-char-name-edit')) {
                    startLobbyCharNameEdit();
                }
            });
        }
        updateLobbyCharName();
    } catch (e) {}

    document.querySelectorAll('.lobby-menu-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
            const m = btn.dataset.menu;
            if (m === 'SKINS') { openSkinEditor(); return; }
            if (m === 'INVENTORY') { openInventory(); return; }
            if (m === 'STORE') { openStore(); return; }
            if (m === 'FRIENDS') { openFriends(); return; }
            // GUN SKIN EDITOR hata diya (Jimmy) — QUESTS par painter nahi khulega.
            if (skinEditorOpen) closeSkinEditor();
            if (gunPainterOpen) closeGunSkinPainter();
            if (inventoryOpen) closeInventory();
            if (storeOpen) closeStore();
            if (friendsOpen) closeFriends();
    if (typeof playSettingsOpen !== 'undefined' && playSettingsOpen) closePlaySettings();
            lobbyToast(m + ' — Coming soon');
        });
    });

    // ⚙️ PLAY SETTINGS button — Maps + Servers panel kholo.
    try {
        const psBtn = document.getElementById('lobby-play-settings-btn');
        if (psBtn) psBtn.addEventListener('click', () => { try { openPlaySettings(); } catch (e) {} });
    } catch (e) {}

    // 🖱️ Lobby drag & drop — title aur ANYMAYS card draggable hain.
    // (Right panel hata diya — uske buttons ab alag items hain, unki
    // drag/resize layoutLobbyLeftItems wale loop me hoti hai.)
    // Position save hoti hai.
    try {
        const titleEl = document.getElementById('lobby-title');
        makeLobbyPanelDraggable(titleEl, 'title', titleEl);
    } catch (e) {}

    // 📏 Lobby resize — ↘ grip se title aur card ki size badlo.
    try {
        const titleEl = document.getElementById('lobby-title');
        const titleResize = titleEl ? titleEl.querySelector('.lobby-resize-handle') : null;
        makeLobbyPanelResizable(titleEl, 'title', titleResize);
        const cardEl = document.getElementById('lobby-card');
        const cardResize = cardEl ? cardEl.querySelector('.lobby-resize-handle') : null;
        makeLobbyPanelResizable(cardEl, 'card', cardResize);
    } catch (e) {}

    // 📋 COPY LAYOUT — saari panel positions copy karo, mujhe bhej do,
    // main unhe file me default kar dunga.
    const copyLayoutBtn = document.getElementById('lobby-copy-layout-btn');
    if (copyLayoutBtn) copyLayoutBtn.addEventListener('click', () => {
        const json = lobbyLayoutJSON();
        const done = () => lobbyToast('Layout copied — send it to me and I will make it the default!');
        try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(json).then(done, () => { lobbyToast('Layout: ' + json); });
            } else { lobbyToast('Layout: ' + json); }
        } catch (e) { lobbyToast('Layout: ' + json); }
    });
    const resetLayoutBtn = document.getElementById('lobby-reset-layout-btn');
    if (resetLayoutBtn) resetLayoutBtn.addEventListener('click', () => {
        clearLobbyPanelPos();
        location.reload();
    });

    if (card && header) {
        let isDragging = false;
        let startX = 0, startY = 0;

        header.addEventListener('mousedown', (e) => {
            // Card drag bhi sirf mod ke liye.
            if (!isLobbyLayoutMod()) return;
            isDragging = true;
            startX = e.clientX - card.offsetLeft;
            startY = e.clientY - card.offsetTop;
            e.preventDefault();
        });

        window.addEventListener('mousemove', (e) => {
            if (!isDragging) return;
            let newX = e.clientX - startX;
            let newY = e.clientY - startY;

            newX = Math.max(0, Math.min(window.innerWidth - card.offsetWidth, newX));
            newY = Math.max(0, Math.min(window.innerHeight - header.offsetHeight, newY));

            card.style.left = newX + 'px';
            card.style.top = newY + 'px';
            card.style.bottom = 'auto';
            card.style.transform = 'none';
        });

        window.addEventListener('mouseup', () => {
            if (!isDragging) return;
            isDragging = false;
            // ANYMAYS card ki position bhi save karo.
            try { saveLobbyPanelPos('card', card.offsetLeft, card.offsetTop, 0, card.offsetWidth, 0); } catch (e) {}
        });

        header.addEventListener('touchstart', (e) => {
            // Card drag bhi sirf mod ke liye.
            if (!isLobbyLayoutMod()) return;
            isDragging = true;
            const touch = e.touches[0];
            startX = touch.clientX - card.offsetLeft;
            startY = touch.clientY - card.offsetTop;
        }, { passive: true });

        window.addEventListener('touchmove', (e) => {
            if (!isDragging) return;
            const touch = e.touches[0];
            let newX = touch.clientX - startX;
            let newY = touch.clientY - startY;
            card.style.left = newX + 'px';
            card.style.top = newY + 'px';
            card.style.bottom = 'auto';
            card.style.transform = 'none';
        }, { passive: true });

        window.addEventListener('touchend', () => {
            if (!isDragging) return;
            isDragging = false;
            try { saveLobbyPanelPos('card', card.offsetLeft, card.offsetTop, 0, card.offsetWidth, 0); } catch (e) {}
        });
    }

    if (minimizeBtn && bodyContent) {
        let isMinimized = false;
        minimizeBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            isMinimized = !isMinimized;
            if (isMinimized) {
                bodyContent.style.display = 'none';
                minimizeBtn.textContent = '+';
            } else {
                bodyContent.style.display = 'block';
                minimizeBtn.textContent = '-';
            }
        });
    }

    document.querySelectorAll('.custom-part-input').forEach(input => {
        input.addEventListener('input', (e) => {
            const partName = e.target.dataset.part;
            const prop = e.target.dataset.prop;
            updatePartProperty(partName, prop, e.target.value);
        });
    });

    const slider = document.getElementById('lobby-size-slider');
    if (slider) {
        slider.value = String(lobbyPlayerSize);
        slider.addEventListener('input', () => { setLobbyPlayerSize(slider.value); });
    }
    const rotSlider = document.getElementById('lobby-rotate-slider');
    if (rotSlider) {
        rotSlider.value = String(lobbyPlayerRotate);
        rotSlider.addEventListener('input', () => { setLobbyPlayerRotate(rotSlider.value); });
    }
    const rotLeft = document.getElementById('lobby-rotate-left');
    if (rotLeft) rotLeft.addEventListener('click', () => { setLobbyPlayerRotate(lobbyPlayerRotate - 15); });
    const rotRight = document.getElementById('lobby-rotate-right');
    if (rotRight) rotRight.addEventListener('click', () => { setLobbyPlayerRotate(lobbyPlayerRotate + 15); });
    const flipBtn = document.getElementById('lobby-flip');
    if (flipBtn) flipBtn.addEventListener('click', () => { setLobbyPlayerRotate(lobbyPlayerRotate === 180 ? 0 : 180); });
    // 👥 SIDE CHARACTER (joined friend) — size/turn sliders + copy/reset (admin only, mod-sections me hai).
    const sideSizeSlider = document.getElementById('lobby-side-size-slider');
    if (sideSizeSlider) {
        sideSizeSlider.value = String(sideCharSize);
        sideSizeSlider.addEventListener('input', () => { setSideCharSize(sideSizeSlider.value); });
    }
    const sideTurnSlider = document.getElementById('lobby-side-turn-slider');
    if (sideTurnSlider) {
        sideTurnSlider.value = String(sideCharTurn);
        sideTurnSlider.addEventListener('input', () => { setSideCharTurn(sideTurnSlider.value); });
    }
    const sideCopyBtn = document.getElementById('lobby-side-copy-layout');
    if (sideCopyBtn) sideCopyBtn.addEventListener('click', () => { copySideCharLayout(); });
    const sideResetBtn = document.getElementById('lobby-side-reset');
    if (sideResetBtn) sideResetBtn.addEventListener('click', () => { resetSideChar(); });
    // 🖱️ Side character drag — ek dafa attach karo (window par, overlay target check andar hai).
    if (!sideCharDragWired) {
        sideCharDragWired = true;
        window.addEventListener('mousedown', sideCharOverlayMouseDown);
        window.addEventListener('mousemove', sideCharOverlayMouseMove);
        window.addEventListener('mouseup', sideCharOverlayMouseUp);
    }
    const gunXSlider = document.getElementById('lobby-gun-x-slider');
    if (gunXSlider) {
        gunXSlider.value = String(lobbyGunX);
        gunXSlider.addEventListener('input', () => { setLobbyGunX(gunXSlider.value); });
    }
    const gunYSlider = document.getElementById('lobby-gun-y-slider');
    if (gunYSlider) {
        gunYSlider.value = String(lobbyGunY);
        gunYSlider.addEventListener('input', () => { setLobbyGunY(gunYSlider.value); });
    }
    const gunZSlider = document.getElementById('lobby-gun-z-slider');
    if (gunZSlider) {
        gunZSlider.value = String(lobbyGunZ);
        gunZSlider.addEventListener('input', () => { setLobbyGunZ(gunZSlider.value); });
    }
    const gunSizeSlider = document.getElementById('lobby-gun-size-slider');
    if (gunSizeSlider) {
        gunSizeSlider.value = String(lobbyGunScale);
        gunSizeSlider.addEventListener('input', () => { setLobbyGunScale(gunSizeSlider.value); });
    }
    const gunResetBtn = document.getElementById('lobby-gun-reset');
    if (gunResetBtn) gunResetBtn.addEventListener('click', () => { resetLobbyGun(); });
    const crouchHipSlider = document.getElementById('lobby-crouch-hip-slider');
    if (crouchHipSlider) {
        crouchHipSlider.value = String(crouchHip);
        crouchHipSlider.addEventListener('input', () => { setCrouchHip(crouchHipSlider.value); });
    }
    const crouchKneeSlider = document.getElementById('lobby-crouch-knee-slider');
    if (crouchKneeSlider) {
        crouchKneeSlider.value = String(crouchKnee);
        crouchKneeSlider.addEventListener('input', () => { setCrouchKnee(crouchKneeSlider.value); });
    }
    const crouchDropSlider = document.getElementById('lobby-crouch-drop-slider');
    if (crouchDropSlider) {
        crouchDropSlider.value = String(crouchDrop);
        crouchDropSlider.addEventListener('input', () => { setCrouchDrop(crouchDropSlider.value); });
    }
    const crouchResetBtn = document.getElementById('lobby-crouch-reset');
    if (crouchResetBtn) crouchResetBtn.addEventListener('click', () => { resetCrouchPose(); });
    const crouchPreviewBtn = document.getElementById('lobby-crouch-preview-btn');
    if (crouchPreviewBtn) {
        crouchPreviewBtn.textContent = lobbyCrouchPreview ? 'STAND UP (CLOSE PREVIEW)' : 'SIT PREVIEW (SEE IT SITTING)';
        crouchPreviewBtn.addEventListener('click', () => { setLobbyCrouchPreview(!lobbyCrouchPreview); });
    }
    applyLobbyCrouchPose();
}

// 🎨 SKIN EDITOR UI — T-pose preview + direct paint + palette + publish/code.
const SKIN_PALETTE = ['#c68642', '#e8b88a', '#8d5524', '#3b2416', '#6b4423', '#00a8b5', '#1a9e8f', '#3b449b', '#222222', '#ffffff', '#ff0000', '#00ff00', '#0000ff', '#ffff00', '#ff00ff', '#00ffff', '#ff8800', '#8800ff', '#00ffcc', '#ffc400', '#888888', '#4a2511'];

function restoreLobbyPose() {
    if (!lobbySteveParts) return;
    try {
        applyCustomTransformsToParts(lobbySteveParts);
        // Haath CUSTOM pose me rehte hain (gun-hold overwrite hata diya —
        // warna skin editor band karte hi haath phir galat ho jate).
        if (lobbyGunGroup) lobbyGunGroup.visible = true;
        applyLobbyGunTransform();
        applyLobbyCrouchPose();
    } catch (e) {}
}

function setSkinTPose(on) {
    if (!lobbySteveParts || !lobbyCharacter) return;
    try {
        if (on) {
            // T-pose: dono haath seedhe side par, taange seedhi, gun chhupa do.
            lobbySteveParts.leftArmGroup.rotation.set(0, 0, -Math.PI / 2);
            lobbySteveParts.rightArmGroup.rotation.set(0, 0, Math.PI / 2);
            lobbySteveParts.leftElbowMesh.rotation.set(0, 0, 0);
            lobbySteveParts.rightElbowMesh.rotation.set(0, 0, 0);
            lobbySteveParts.leftLeg.rotation.set(0, 0, -0.08);
            lobbySteveParts.rightLeg.rotation.set(0, 0, 0.08);
            lobbySteveParts.leftKneeMesh.rotation.set(0, 0, 0);
            lobbySteveParts.rightKneeMesh.rotation.set(0, 0, 0);
            lobbyCharacter.position.y = 0;
            if (lobbyGunGroup) lobbyGunGroup.visible = false;
        } else {
            restoreLobbyPose();
        }
    } catch (e) {}
}

function updateSkinColorPreview() {
    const pv = document.getElementById('skin-color-preview');
    if (pv) {
        pv.style.background = skinEraser ? '#111' : skinEditorColor;
        pv.textContent = skinEraser ? 'E' : '';
        pv.style.color = '#fff'; pv.style.textAlign = 'center'; pv.style.fontSize = '12px'; pv.style.lineHeight = '22px';
    }
    const eb = document.getElementById('skin-eraser-btn');
    if (eb) eb.style.background = skinEraser ? '#ff8800' : '#334155';
}

// 2D grid hata diya — sirf 3D character par paint hota hai. Ye sirf batata hai
// ke aakhri dafa kis part/face par paint hua (panel me "Last painted" line).
function updateSkinPartLabel() {
    const nameEl = document.getElementById('skin-part-name');
    if (!nameEl || !draftSkin) return;
    const def = SKIN_PARTS[skinGridPart()];
    if (def) nameEl.textContent = def.label + '  (' + def.w + ' x ' + def.h + ')';
}

function skinPaintPixel(part, x, y) {
    if (!draftSkin) return false;
    const def = SKIN_PARTS[part];
    if (!def || x < 0 || x >= def.w || y < 0 || y >= def.h) return false;
    const idx = y * def.w + x;
    const col = skinEraser ? defaultSkin()[part][idx] : skinEditorColor;
    if (draftSkin[part][idx] === col) return false;
    draftSkin[part][idx] = col;
    return true;
}
function skinSaveDraft() {
    if (!draftSkin) return;
    try { localStorage.setItem(skinDraftKey(), encodeSkinCode(draftSkin)); } catch (err) {}
}
// 🖱️ Direct paint — 3D character par click/drag se pixel rang do.
// Raycast se pata chalta hai kis mesh, kis face aur kis UV par click hua,
// phir UV se grid ka pixel nikalta hai (face ke crop ke hisaab se).
let skinRaycaster = null;
let skinPainting3D = false;
let skinDragStartX = 0, skinDragStartY = 0, skinDragLastX = 0, skinDragMoved = false;
function skinEditorMeshes() {
    if (!lobbySteveParts) return [];
    return [lobbySteveParts.head, lobbySteveParts.body, lobbySteveParts.leftArmUpper, lobbySteveParts.leftArmLower, lobbySteveParts.rightArmUpper, lobbySteveParts.rightArmLower, lobbySteveParts.leftThigh, lobbySteveParts.leftShin, lobbySteveParts.rightThigh, lobbySteveParts.rightShin].filter(Boolean);
}
function skinCellFromHit(hit) {
    const mesh = hit.object;
    const map = mesh.userData._skinMap;
    if (!map || !hit.uv || hit.faceIndex === undefined || hit.faceIndex === null) return null;
    const face = Math.floor(hit.faceIndex / 2); // 0:+x 1:-x 2:+y 3:-y 4:+z 5:-z
    const u = hit.uv.x, v = hit.uv.y;
    let part = map.part, fw, fh, ox, oy;
    if (face === 4) { fw = map.w; fh = map.h; ox = 0; oy = 0; } // front (+z)
    else if (face === 5) { part = map.backPart || map.part; fw = map.w; fh = map.h; ox = 0; oy = 0; } // back (-z) — alag grid
    else if (face === 0 || face === 1) { part = map.sidePart || map.part; fw = map.cw; fh = map.h; ox = 0; oy = 0; } // side (+x/-x) — alag grid
    else if (face === 2) { fw = map.w; fh = map.ch; ox = 0; oy = 0; }
    else { fw = map.w; fh = map.ch; ox = 0; oy = map.h - map.ch; }
    let cx = Math.floor(u * fw);
    let cy = Math.floor((1 - v) * fh);
    cx = Math.max(0, Math.min(fw - 1, cx));
    cy = Math.max(0, Math.min(fh - 1, cy));
    return { part, x: ox + cx, y: map.y0 + oy + cy };
}
function skinRaycastPaint(e) {
    if (!skinEditorOpen || !draftSkin || !lobbySteveParts || !lobbyCamera) return false;
    if (!skinRaycaster) skinRaycaster = new THREE.Raycaster();
    const nx = (e.clientX / window.innerWidth) * 2 - 1;
    const ny = -(e.clientY / window.innerHeight) * 2 + 1;
    skinRaycaster.setFromCamera({ x: nx, y: ny }, lobbyCamera);
    const hits = skinRaycaster.intersectObjects(skinEditorMeshes(), false);
    if (!hits.length) return false;
    const cell = skinCellFromHit(hits[0]);
    if (!cell) return false;
    const changed = skinPaintPixel(cell.part, cell.x, cell.y);
    // Last painted part/face yaad rakho taake panel me dikh sake.
    skinEditorPart = skinFrontPart(cell.part);
    skinEditorSide = cell.part.endsWith('B') ? 'back' : (cell.part.endsWith('S') ? 'side' : 'front');
    updateSkinPartLabel();
    if (changed) {
        if (lobbySteveParts) applySkinToCharacter(lobbySteveParts, draftSkin, true);
        skinSaveDraft();
    }
    return true;
}
function skinOverlayMouseDown(e) {
    const overlay = document.getElementById('name-overlay');
    if (!skinEditorOpen || e.target !== overlay) return;
    skinPainting3D = true;
    skinDragStartX = e.clientX; skinDragStartY = e.clientY; skinDragLastX = e.clientX;
    skinDragMoved = false;
    // Abhi paint nahi karte — pehle pata chale click hai ya drag.
}
function skinOverlayMouseMove(e) {
    if (!skinPainting3D) return;
    if (e.buttons === 0) { skinPainting3D = false; skinDragMoved = false; return; }
    const totalDx = e.clientX - skinDragStartX;
    const totalDy = e.clientY - skinDragStartY;
    if (!skinDragMoved && Math.abs(totalDx) < 6 && Math.abs(totalDy) < 6) return; // abhi click jaisa hai
    skinDragMoved = true;
    const dx = e.clientX - skinDragLastX;
    skinDragLastX = e.clientX;
    // Drag right = player ka front right ki taraf ghume, peeche dikhne lage (0.5° per pixel).
    let v = lobbyPlayerRotate + dx * 0.5;
    v = ((v + 180) % 360 + 360) % 360 - 180; // wrap -180..180 taake poora ghoom sake
    setLobbyPlayerRotate(v);
}
function skinOverlayMouseUp(e) {
    // Click tha — paint usi jagah karo jahan click kiya tha (mousedown point), mouseup wali jagah nahi.
    if (skinPainting3D && !skinDragMoved) skinRaycastPaint({ clientX: skinDragStartX, clientY: skinDragStartY });
    skinPainting3D = false;
    skinDragMoved = false;
}

function publishSkin() {
    if (!draftSkin) return;
    currentSkin = cloneSkin(draftSkin);
    try { localStorage.setItem(skinCodeKey(), encodeSkinCode(currentSkin)); } catch (e) {}
    applySkinToAll();
    // Apni nayi skin server ko bhejo taake doosre players ko dikhe.
    try { sendMySkinToServer(); } catch (e) {}
    // Editor khula hai to preview par boxes wapas lagao (publish ke baad bhi).
    if (skinEditorOpen && lobbySteveParts) applySkinToCharacter(lobbySteveParts, draftSkin, true);
    const code = encodeSkinCode(currentSkin);
    const wrap = document.getElementById('skin-code-wrap');
    const ta = document.getElementById('skin-code-text');
    if (wrap) wrap.style.display = 'block';
    if (ta) ta.value = code;
    const st = document.getElementById('skin-status');
    if (st) st.textContent = 'Published! Skin applied to the player. The code is below — send it to me.';
}

function resetSkinEditor() {
    draftSkin = defaultSkin();
    if (lobbySteveParts) applySkinToCharacter(lobbySteveParts, draftSkin, true);
    try { localStorage.setItem(skinDraftKey(), encodeSkinCode(draftSkin)); } catch (e) {}
    const st = document.getElementById('skin-status');
    if (st) st.textContent = 'Skin reset — back to the original look.';
}

function removePublishedSkin() {
    currentSkin = null;
    // Apni account ki key + purani shared key dono hatao, taake dobara
    // login par purani skin wapas migrate na ho.
    try { localStorage.removeItem(skinCodeKey()); } catch (e) {}
    try { localStorage.removeItem(SKIN_CODE_KEY); } catch (e) {}
    draftSkin = defaultSkin();
    applySkinToAll();
    // Skin hat gayi — server ko bhi batao taake doosre players ko dikhe.
    try { sendMySkinToServer(); } catch (e) {}
    if (lobbySteveParts) applySkinToCharacter(lobbySteveParts, draftSkin, true);
    const st = document.getElementById('skin-status');
    if (st) st.textContent = 'Skin removed — player is back to the original look.';
}

function copySkinCode() {
    const ta = document.getElementById('skin-code-text');
    if (!ta || !ta.value) return;
    const st = document.getElementById('skin-status');
    try {
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(ta.value).then(() => { if (st) st.textContent = 'Code copied!'; }).catch(() => { ta.select(); document.execCommand('copy'); if (st) st.textContent = 'Code copied!'; });
        else { ta.select(); document.execCommand('copy'); if (st) st.textContent = 'Code copied!'; }
    } catch (e) {}
}

function loadSkinCode() {
    const inp = document.getElementById('skin-load-code');
    const code = inp ? inp.value.trim() : '';
    const skin = decodeSkinCode(code);
    const st = document.getElementById('skin-status');
    if (!skin) { if (st) st.textContent = 'Wrong code — check it again.'; return; }
    draftSkin = cloneSkin(skin);
    if (lobbySteveParts) applySkinToCharacter(lobbySteveParts, draftSkin, true);
    try { localStorage.setItem(skinDraftKey(), encodeSkinCode(draftSkin)); } catch (e) {}
    if (st) st.textContent = 'Skin loaded! Press PUBLISH to apply it.';
}

// 📤 Texture upload — 64x64 Minecraft skin PNG se skin banao (Alex jaisi).
// Image ko 64x64 canvas par draw karke pixels parho, phir wahi layout
// (head/body/arms/legs, front/back/side, overlay, 12->10 resample) lagao.
// Slim (Alex, 3px arms) bhi auto-detect: Slim me baazu ke face ki boundary
// par do padosi pixel milte hain (front/back 3px), Classic me alag face.
// Slim ke front/back 3px hain (side 4px hi rehta hai), is liye unko 4-wide
// grid par stretch karke parha jata hai — warna Slim skin ki arm par tan
// patti dikhti hai.
let lastTextureWasSlim = false;
function skinFromTextureImage(img) {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 64;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, 0, 0, 64, 64);
    const data = ctx.getImageData(0, 0, 64, 64).data;
    function px(x, y) { const i = (y * 64 + x) * 4; return [data[i], data[i + 1], data[i + 2], data[i + 3]]; }
    function hex(rgb) { return '#' + ((1 << 24) + (rgb[0] << 16) + (rgb[1] << 8) + rgb[2]).toString(16).slice(1); }
    // Slim detect: baazu ke face ki boundary par do padosi pixel milte
    // hain ya nahi. Slim (3px arms) me front/back ke kinare par dono taraf
    // wahi face hota hai, Classic (4px) me alag face. Alex (Slim) 26/36,
    // HOOD/Jimmy (Classic) 4/36 aur 14/36 — threshold 18 se upar Slim.
    let _slimScore = 0;
    for (let y = 20; y < 32; y++) {
        if (px(43, y).join() === px(44, y).join()) _slimScore++;
        if (px(47, y).join() === px(48, y).join()) _slimScore++;
    }
    for (let y = 52; y < 64; y++) {
        if (px(35, y).join() === px(36, y).join()) _slimScore++;
    }
    const isSlim = _slimScore >= 18;
    lastTextureWasSlim = isSlim;
    // Base sirf base layer (overlay composite NAHI — outer layer alag se
    // aata hai). Transparent base pixel ko us part ki FRONT grid se bharo
    // (skin tone nahi, warna leg par tan patti lagti hai — HOOD wali).
    function extractBase(x0, y0, w, h, tw, th, fallback) {
        const out = [];
        for (let ty = 0; ty < th; ty++) {
            const sy = Math.floor(ty * h / th);
            for (let tx = 0; tx < tw; tx++) {
                const sx = Math.floor(tx * w / tw);
                const p = px(x0 + sx, y0 + sy);
                if (p[3] === 0) {
                    if (fallback) out.push(fallback[ty * tw + tx]);
                    else out.push('#c68642');
                } else out.push(hex(p));
            }
        }
        return out;
    }
    // Outer layer — transparent jahan overlay khaali hai (null = base dikhe).
    function extractOuter(x0, y0, w, h, tw, th) {
        const out = [];
        for (let ty = 0; ty < th; ty++) {
            const sy = Math.floor(ty * h / th);
            for (let tx = 0; tx < tw; tx++) {
                const sx = Math.floor(tx * w / tw);
                const p = px(x0 + sx, y0 + sy);
                out.push(p[3] > 0 ? hex(p) : null);
            }
        }
        return out;
    }
    // [x0, y0, w, h, tw, th] — Classic: arm front/back 4px. Slim: arm
    // front/back 3px (side 4px), back 1px pehle shuru hota hai.
    const REGIONS = isSlim ? {
        head: [8, 8, 8, 8, 8, 8],
        headB: [24, 8, 8, 8, 8, 8],
        headS: [0, 8, 8, 8, 8, 8],
        body: [20, 20, 8, 12, 8, 10],
        bodyB: [32, 20, 8, 12, 8, 10],
        bodyS: [16, 20, 4, 12, 4, 10],
        armR: [44, 20, 3, 12, 4, 10],
        armRB: [51, 20, 3, 12, 4, 10],
        armRS: [40, 20, 4, 12, 4, 10],
        armL: [36, 52, 3, 12, 4, 10],
        armLB: [43, 52, 3, 12, 4, 10],
        armLS: [32, 52, 4, 12, 4, 10],
        legR: [4, 20, 4, 12, 4, 10],
        legRB: [12, 20, 4, 12, 4, 10],
        legRS: [0, 20, 4, 12, 4, 10],
        legL: [20, 52, 4, 12, 4, 10],
        legLB: [28, 52, 4, 12, 4, 10],
        legLS: [16, 52, 4, 12, 4, 10],
    } : {
        head: [8, 8, 8, 8, 8, 8],
        headB: [24, 8, 8, 8, 8, 8],
        headS: [0, 8, 8, 8, 8, 8],
        body: [20, 20, 8, 12, 8, 10],
        bodyB: [32, 20, 8, 12, 8, 10],
        bodyS: [16, 20, 4, 12, 4, 10],
        armR: [44, 20, 4, 12, 4, 10],
        armRB: [52, 20, 4, 12, 4, 10],
        armRS: [40, 20, 4, 12, 4, 10],
        armL: [36, 52, 4, 12, 4, 10],
        armLB: [44, 52, 4, 12, 4, 10],
        armLS: [32, 52, 4, 12, 4, 10],
        legR: [4, 20, 4, 12, 4, 10],
        legRB: [12, 20, 4, 12, 4, 10],
        legRS: [0, 20, 4, 12, 4, 10],
        legL: [20, 52, 4, 12, 4, 10],
        legLB: [28, 52, 4, 12, 4, 10],
        legLS: [16, 52, 4, 12, 4, 10],
    };
    const OUTER_REGIONS = isSlim ? {
        hat: [40, 8, 8, 8, 8, 8],
        hatB: [56, 8, 8, 8, 8, 8],
        hatS: [32, 8, 8, 8, 8, 8],
        jacket: [20, 36, 8, 12, 8, 10],
        jacketB: [32, 36, 8, 12, 8, 10],
        jacketS: [16, 36, 4, 12, 4, 10],
        sleeveR: [44, 36, 3, 12, 4, 10],
        sleeveRB: [51, 36, 3, 12, 4, 10],
        sleeveRS: [40, 36, 4, 12, 4, 10],
        sleeveL: [52, 52, 3, 12, 4, 10],
        sleeveLB: [59, 52, 3, 12, 4, 10],
        sleeveLS: [48, 52, 4, 12, 4, 10],
        pantsR: [4, 36, 4, 12, 4, 10],
        pantsRB: [12, 36, 4, 12, 4, 10],
        pantsRS: [0, 36, 4, 12, 4, 10],
        pantsL: [4, 52, 4, 12, 4, 10],
        pantsLB: [12, 52, 4, 12, 4, 10],
        pantsLS: [0, 52, 4, 12, 4, 10],
    } : {
        hat: [40, 8, 8, 8, 8, 8],
        hatB: [56, 8, 8, 8, 8, 8],
        hatS: [32, 8, 8, 8, 8, 8],
        jacket: [20, 36, 8, 12, 8, 10],
        jacketB: [32, 36, 8, 12, 8, 10],
        jacketS: [16, 36, 4, 12, 4, 10],
        sleeveR: [44, 36, 4, 12, 4, 10],
        sleeveRB: [52, 36, 4, 12, 4, 10],
        sleeveRS: [40, 36, 4, 12, 4, 10],
        sleeveL: [52, 52, 4, 12, 4, 10],
        sleeveLB: [60, 52, 4, 12, 4, 10],
        sleeveLS: [48, 52, 4, 12, 4, 10],
        pantsR: [4, 36, 4, 12, 4, 10],
        pantsRB: [12, 36, 4, 12, 4, 10],
        pantsRS: [0, 36, 4, 12, 4, 10],
        pantsL: [4, 52, 4, 12, 4, 10],
        pantsLB: [12, 52, 4, 12, 4, 10],
        pantsLS: [0, 52, 4, 12, 4, 10],
    };
    const skin = {};
    const FRONT_OF = { headB: 'head', headS: 'head', bodyB: 'body', bodyS: 'body', armLB: 'armL', armLS: 'armL', armRB: 'armR', armRS: 'armR', legLB: 'legL', legLS: 'legL', legRB: 'legR', legRS: 'legR' };
    ['head', 'body', 'armL', 'armR', 'legL', 'legR'].forEach((part) => {
        const r = REGIONS[part];
        skin[part] = extractBase(r[0], r[1], r[2], r[3], r[4], r[5], null);
    });
    Object.keys(REGIONS).forEach((part) => {
        if (skin[part]) return;
        const r = REGIONS[part];
        skin[part] = extractBase(r[0], r[1], r[2], r[3], r[4], r[5], skin[FRONT_OF[part]]);
    });
    Object.keys(OUTER_REGIONS).forEach((part) => {
        const r = OUTER_REGIONS[part];
        skin[part] = extractOuter(r[0], r[1], r[2], r[3], r[4], r[5]);
    });
    // Safai: baalon ka orange sirf head par — arms/legs/body se hatao.
    const HAIR = { '#e58d3f': 1, '#f3a858': 1, '#eb983f': 1, '#de812e': 1 };
    Object.keys(skin).forEach((part) => {
        if (part === 'head' || part === 'headB' || part === 'headS') return;
        if (part in OUTER_REGIONS) return;
        const def = SKIN_PARTS[part];
        const w = def.w, h = def.h;
        const grid = skin[part];
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
            const i = y * w + x;
            if (HAIR[grid[i]]) {
                let repl = x > 0 ? grid[i - 1] : grid[i + 1];
                if (HAIR[repl]) repl = y < 5 ? '#8cbe8a' : '#efdabf';
                grid[i] = repl;
            }
        }
    });
    const ok = [...SKIN_PART_ORDER, ...SKIN_OUTER_PART_ORDER].every((p) => skin[p] && skin[p].length === SKIN_PARTS[p].w * SKIN_PARTS[p].h);
    return ok ? skin : null;
}

function handleSkinTextureUpload(e) {
    const file = e.target && e.target.files && e.target.files[0];
    const st = document.getElementById('skin-status');
    if (!file) return;
    if (!file.type || file.type.indexOf('image/') !== 0) {
        if (st) st.textContent = 'Upload an image file only (PNG).';
        e.target.value = '';
        return;
    }
    const reader = new FileReader();
    reader.onload = function () {
        const img = new Image();
        img.onload = function () {
            try {
                const skin = skinFromTextureImage(img);
                if (!skin) { if (st) st.textContent = 'Texture not recognized — use a 64x64 Minecraft skin PNG.'; return; }
                draftSkin = skin;
                if (lobbySteveParts) applySkinToCharacter(lobbySteveParts, draftSkin, true);
                skinSaveDraft();
                updateSkinPartLabel();
                if (st) st.textContent = lastTextureWasSlim ? 'Texture loaded! (Slim arms — 3px) Press PUBLISH to apply it.' : 'Texture loaded! Press PUBLISH to apply it.';
            } catch (err) {
                if (st) st.textContent = 'Texture did not load — try again.';
            }
        };
        img.onerror = function () { if (st) st.textContent = 'Image will not open — use a PNG file.'; };
        img.src = reader.result;
    };
    reader.onerror = function () { if (st) st.textContent = 'File could not be read.'; };
    reader.readAsDataURL(file);
    e.target.value = '';
}

function openSkinEditor() {
    const overlay = document.getElementById('name-overlay');
    if (!overlay || document.getElementById('skin-editor-panel')) return;
    if (inventoryOpen) closeInventory();
    if (storeOpen) closeStore();
    if (friendsOpen) closeFriends();
    if (typeof playSettingsOpen !== 'undefined' && playSettingsOpen) closePlaySettings();
    if (!lobbySteveParts) { try { createLobbyCharacter(); } catch (e) {} }
    if (!lobbySteveParts) return;
    try {
        const dRaw = localStorage.getItem(skinDraftKey());
        draftSkin = (dRaw ? decodeSkinCode(dRaw) : null) || (currentSkin ? cloneSkin(currentSkin) : defaultSkin());
    } catch (e) { draftSkin = currentSkin ? cloneSkin(currentSkin) : defaultSkin(); }
    skinEditorPart = 'head';
    skinEditorSide = 'front';
    skinEraser = false;

    const palette = SKIN_PALETTE.map((c) => `<button class="skin-color-btn" data-color="${c}" style="width:22px;height:22px;background:${c};border:2px solid #555;border-radius:4px;cursor:pointer;padding:0;" title="${c}"></button>`).join('');

    const panel = document.createElement('div');
    panel.id = 'skin-editor-panel';
    // 📍 Position/size — saved layout (pointerx_lobby_pos_skins) ya baked default.
    // Admin drag/resize kar sakta hai (mod-gated); COPY LAYOUT se code bhej do.
    const kp = getCenteredPanelPos('skins', 1021, 704); // 🎨 Beech me khule (saved ho to wahi).
    const kpW = Math.max(200, kp.width || 320);
    const kpH = Math.max(200, kp.height || 600);
    panel.style.cssText = 'position:absolute;left:' + kp.left + 'px;top:' + kp.top + 'px;width:' + kpW + 'px;height:' + kpH + 'px;background:rgba(8,16,60,0.98);padding:14px;overflow-y:auto;z-index:20;color:white;font-family:monospace;box-sizing:border-box;';
    panel.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;">
            <div id="skin-drag-handle" style="font-size:16px;font-weight:900;color:#00ffcc;cursor:move;user-select:none;">SKIN EDITOR</div>
            <button id="skin-close-btn" style="background:#222;color:#fff;border:1px solid #444;width:28px;height:28px;border-radius:4px;font-weight:bold;cursor:pointer;">✕</button>
        </div>
        <button id="skin-copy-layout-btn" style="width:100%;margin-top:10px;padding:7px;font-size:12px;font-weight:900;background:#2a6cff;color:white;border:none;border-radius:6px;cursor:pointer;">📋 COPY LAYOUT</button>
        <div style="font-size:11px;color:#aaa;margin-top:6px;line-height:1.5;">The player stands in a T-pose covered with small pixel boxes. Click directly on the character to paint — only the pixel you click gets colored. Drag to rotate the player (to paint the back and sides). Front, back and sides are separate; front colors will not appear on the back.</div>
        <div style="font-size:11px;color:#aaa;margin-top:6px;">Last painted: <span id="skin-part-name" style="color:#00ffcc;"></span></div>
        <div style="font-size:12px;font-weight:bold;color:#00ffcc;margin-top:10px;">COLOR</div>
        <div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:6px;">${palette}</div>
        <div style="display:flex;gap:6px;margin-top:8px;align-items:center;">
            <input type="color" id="skin-custom-color" value="${skinEditorColor}" style="width:36px;height:28px;padding:0;border:1px solid #444;background:#111;cursor:pointer;">
            <button id="skin-eraser-btn" style="padding:6px 10px;font-size:11px;font-weight:bold;background:#334155;color:white;border:none;border-radius:4px;cursor:pointer;">ERASER</button>
            <span id="skin-color-preview" style="display:inline-block;width:22px;height:22px;border:2px solid #555;border-radius:4px;background:${skinEditorColor};vertical-align:middle;"></span>
        </div>
        <button id="skin-publish-btn" style="width:100%;padding:12px;margin-top:12px;font-size:14px;font-weight:900;background:#ffc400;color:#111;border:none;border-radius:8px;cursor:pointer;">PUBLISH SKIN</button>
        <div style="display:flex;gap:6px;margin-top:8px;">
            <button id="skin-reset-btn" style="flex:1;padding:8px;font-size:12px;font-weight:bold;background:#334155;color:white;border:none;border-radius:6px;cursor:pointer;">RESET SKIN</button>
            <button id="skin-remove-btn" style="flex:1;padding:8px;font-size:12px;font-weight:bold;background:#7f1d1d;color:white;border:none;border-radius:6px;cursor:pointer;">REMOVE SKIN</button>
        </div>
        <div id="skin-status" style="min-height:16px;font-size:12px;color:#00ffcc;margin-top:8px;"></div>
        <div id="skin-code-wrap" style="display:none;margin-top:10px;">
            <div style="font-size:12px;font-weight:bold;color:#00ffcc;">SKIN CODE — send it to me and I will make it the default</div>
            <textarea id="skin-code-text" readonly style="width:100%;height:64px;box-sizing:border-box;margin-top:4px;background:#111;color:#00ffcc;border:1px solid #444;border-radius:6px;font-size:11px;padding:6px;"></textarea>
            <button id="skin-copy-code-btn" style="width:100%;padding:8px;margin-top:6px;font-weight:bold;background:#2a6cff;color:white;border:none;border-radius:6px;cursor:pointer;font-size:12px;">COPY CODE</button>
        </div>
        <div style="margin-top:12px;">
            <div style="font-size:12px;font-weight:bold;color:#00ffcc;">LOAD CODE</div>
            <input id="skin-load-code" placeholder="Paste the code here" style="width:100%;box-sizing:border-box;margin-top:4px;padding:8px;background:#111;color:white;border:1px solid #444;border-radius:6px;font-size:11px;">
            <button id="skin-load-btn" style="width:100%;padding:8px;margin-top:6px;font-weight:bold;background:#2a6cff;color:white;border:none;border-radius:6px;cursor:pointer;font-size:12px;">LOAD SKIN</button>
        </div>
        <div style="margin-top:12px;">
            <div style="font-size:12px;font-weight:bold;color:#00ffcc;">UPLOAD TEXTURE</div>
            <div style="font-size:11px;color:#aaa;margin-top:4px;">Upload a 64x64 Minecraft skin texture (PNG) — the skin will load automatically.</div>
            <input type="file" id="skin-upload-input" accept="image/*" style="display:none;">
            <button id="skin-upload-btn" style="width:100%;padding:8px;margin-top:6px;font-weight:bold;background:#2a6cff;color:white;border:none;border-radius:6px;cursor:pointer;font-size:12px;">UPLOAD TEXTURE</button>
        </div>
        <span id="skin-resize-handle" style="position:absolute;right:2px;bottom:2px;font-size:13px;color:rgba(255,255,255,0.6);cursor:nwse-resize;user-select:none;">↘</span>`;
    overlay.appendChild(panel);
    try { themeLobbyPanel(panel); showPanelBackdrop(); } catch (e) {} // 🎨 Realistic theme + beech me + backdrop.
    // 🖱️📏 Drag + resize — sirf admin (mod) ke liye (andar isLobbyLayoutMod check hai).
    try { makeLobbyPanelDraggable(panel, 'skins', document.getElementById('skin-drag-handle')); } catch (e) {}
    try { makeLobbyPanelResizable(panel, 'skins', document.getElementById('skin-resize-handle')); } catch (e) {}

    const right = document.getElementById('lobby-right-panel');
    if (right) right.style.display = 'none';
    const card = document.getElementById('lobby-card');
    if (card) card.style.display = 'none';

    setSkinTPose(true);
    if (lobbySteveParts) applySkinToCharacter(lobbySteveParts, draftSkin, true);
    skinEditorOpen = true;
    updateSkinColorPreview();

    document.getElementById('skin-close-btn').addEventListener('click', closeSkinEditor);
    document.getElementById('skin-copy-layout-btn').addEventListener('click', () => copyPanelLayout('skins'));
    panel.querySelectorAll('.skin-color-btn').forEach((b) => {
        b.addEventListener('click', () => { skinEditorColor = b.dataset.color; skinEraser = false; updateSkinColorPreview(); });
    });
    const customColor = document.getElementById('skin-custom-color');
    if (customColor) customColor.addEventListener('input', () => { skinEditorColor = customColor.value; skinEraser = false; updateSkinColorPreview(); });
    const eraserBtn = document.getElementById('skin-eraser-btn');
    if (eraserBtn) eraserBtn.addEventListener('click', () => { skinEraser = !skinEraser; updateSkinColorPreview(); });
    document.getElementById('skin-publish-btn').addEventListener('click', publishSkin);
    document.getElementById('skin-reset-btn').addEventListener('click', resetSkinEditor);
    document.getElementById('skin-remove-btn').addEventListener('click', removePublishedSkin);
    document.getElementById('skin-copy-code-btn').addEventListener('click', copySkinCode);
    document.getElementById('skin-load-btn').addEventListener('click', loadSkinCode);
    document.getElementById('skin-upload-btn').addEventListener('click', () => { const inp = document.getElementById('skin-upload-input'); if (inp) inp.click(); });
    document.getElementById('skin-upload-input').addEventListener('change', handleSkinTextureUpload);
    // Direct paint: character par click/drag (overlay ki khaali jagah par).
    if (overlay) overlay.addEventListener('mousedown', skinOverlayMouseDown);
    window.addEventListener('mousemove', skinOverlayMouseMove);
    window.addEventListener('mouseup', skinOverlayMouseUp);
}

function closeSkinEditor() {
    const panel = document.getElementById('skin-editor-panel');
    if (!skinEditorOpen && !panel) return;
    if (panel) panel.remove();
    const _ov = document.getElementById('name-overlay');
    if (_ov) _ov.removeEventListener('mousedown', skinOverlayMouseDown);
    window.removeEventListener('mousemove', skinOverlayMouseMove);
    window.removeEventListener('mouseup', skinOverlayMouseUp);
    skinPainting3D = false;
    const right = document.getElementById('lobby-right-panel');
    if (right) right.style.display = '';
    // 🏠 Panel wapas usi haal me lao (mod ko G se, dusri Gmail ko chhupa, guest ko khula).
    restoreLobbyCard();
    skinEditorOpen = false;
    try { hidePanelBackdrop(); } catch (e) {} // 🎨 Backdrop band karo.
    draftSkin = null;
    setSkinTPose(false);
    applySkinToAll();
}
// 🎨 GUN SKIN PAINTER — QUEST section. UV image dalo to gun ka white
// (shadow-type) model khulta hai, us par paint karke skin banao,
// PUBLISH se skin inventory me jati hai.
// Har gun ke parts (mesh order) + default colours (extract_gun_parts.js).
const GUN_SKIN_DEFS = {
    ar9: { name: 'AR-9', parts: [0xC9A06B, 0x1C1C1C, 0xC9A06B, 0x1C1C1C, 0x1C1C1C, 0x1C1C1C, 0x555555, 0x1C1C1C, 0x1C1C1C, 0x1C1C1C, 0x333333, 0x1C1C1C, 0x1C1C1C, 0x1C1C1C, 0x1C1C1C, 0x1C1C1C, 0x1C1C1C, 0x333333, 0x1C1C1C] },
    vita: { name: 'VITA', parts: [0xC8954A, 0xC8954A, 0xA67A35, 0x1C1C1C, 0x8A9BAE, 0x1C1C1C, 0x6B7D90, 0x8A9BAE, 0x1C1C1C, 0x8A9BAE, 0x1C1C1C, 0x1A3A5C, 0x1C1C1C, 0x1C1C1C, 0xA67A35, 0x1C1C1C, 0x1C1C1C, 0x1C1C1C, 0x555555, 0x1C1C1C, 0x6B7D90, 0x6B7D90, 0x1C1C1C] },
    revolver: { name: 'Revolver', parts: [0x3A3A3A, 0x222222, 0x3A3A3A, 0x222222, 0x222222, 0x222222, 0x222222, 0x222222, 0x222222, 0x3A3A3A, 0x666666, 0x5C3A21, 0x666666, 0x666666, 0x666666] },
    pistol: { name: 'Pistol', parts: [0x1A1A1A, 0x222222, 0x111111] },
    knife: { name: 'Knife', parts: [0x161616, 0x2E2E2E, 0x2E2E2E, 0x2E2E2E, 0x2E2E2E, 0x2E2E2E, 0x2E2E2E, 0x0D0D0D, 0x111111, 0x4A4A4A, 0xB9C9DE, 0x6A7480, 0xE8EEF5, 0x4A4A4A, 0x4A4A4A, 0x4A4A4A, 0x4A4A4A, 0x4A4A4A, 0x4A4A4A, 0x4A4A4A, 0xB9C9DE] }
};
const GUN_SKIN_UV_COLS = 5;
const GUN_SKIN_UV_CELL = 64; // 16 pixels x 4px per pixel
let gunPainterOpen = false;
let gunPainterGun = 'ar9';
let gunPainterSkin = null; // draft skin: { gunId, custom: [hex], pixels: [per part, 256-char string] }
let gunPainterColor = '#ff0000';
let gunPainterEraser = false;
let gunPainterResizeObs = null;
// Painter ke 3D globals — declare karna LAZMI hai: bina declare kiye
// pehli baar parhne par "is not defined" ReferenceError aata hai aur
// gunPainterBuildModel fail ho jata tha (model kabhi dikhta hi nahi tha).
let gunPainterRenderer = null, gunPainterScene = null, gunPainterCamera = null, gunPainterGroup = null, gunPainterMeshes = [], gunPainterBrush = null, gunPainterRaycaster = null, gunPainterDrag = null, gunPainterYaw = 0.6, gunPainterPitch = 0.15, gunPainterPaintingUV = false;
// 🎨 GUN SKIN PIXELS — har part 16x16 pixels (detailing ke liye).
// Skin format: { id, gunId, name, custom: [hex], pixels: [per part, 256-char string] }.
// Har pixel = base36 char (palette index). Base palette = SKIN_PALETTE
// (22 colours, index 0-21); custom palette = skin.custom (index 22+).
// Is liye skin chhoti rehti hai (~5KB) aur server par aasani se sync hoti hai.
const GUN_SKIN_PIX = 16;
const GUN_SKIN_PIX_COUNT = GUN_SKIN_PIX * GUN_SKIN_PIX; // 256
function gunSkinBasePalette() { return (typeof SKIN_PALETTE !== 'undefined' && Array.isArray(SKIN_PALETTE)) ? SKIN_PALETTE : []; }
function gunSkinCharForIndex(i) { return Math.max(0, Math.min(35, i | 0)).toString(36); }
function gunSkinIndexForChar(ch) { const v = parseInt(String(ch || '0'), 36); return isNaN(v) ? 0 : Math.max(0, Math.min(35, v)); }
function gunSkinNormHex(s) {
    if (typeof s !== 'string') return '#ffffff';
    let h = s.trim().replace('#', '').toLowerCase();
    if (/^[0-9a-f]{3}$/.test(h)) h = h.split('').map((c) => c + c).join('');
    if (!/^[0-9a-f]{6}$/.test(h)) return '#ffffff';
    return '#' + h;
}
// Skin ke palette me colour ka index (base ya custom). Zaroorat par custom me add karo.
function gunSkinColorIndex(skin, hexCss) {
    const hex = gunSkinNormHex(hexCss);
    const base = gunSkinBasePalette();
    const bi = base.findIndex((c) => gunSkinNormHex(c) === hex);
    if (bi !== -1) return bi;
    if (!skin.custom) skin.custom = [];
    let ci = skin.custom.findIndex((c) => gunSkinNormHex(c) === hex);
    if (ci === -1) { skin.custom.push(hex); ci = skin.custom.length - 1; }
    return base.length + ci;
}
function gunSkinIndexColor(skin, idx) {
    const base = gunSkinBasePalette();
    if (idx < base.length) return gunSkinNormHex(base[idx]);
    const ci = idx - base.length;
    if (skin && Array.isArray(skin.custom) && skin.custom[ci]) return gunSkinNormHex(skin.custom[ci]);
    return '#ffffff';
}
function gunSkinBlankPixels(gunId) {
    // Naya skin — sab white (blank canvas, shadow-type model).
    const n = (GUN_SKIN_DEFS[gunId] ? GUN_SKIN_DEFS[gunId].parts.length : 0);
    const skin = { gunId, custom: [], pixels: [] };
    const wi = gunSkinColorIndex(skin, '#ffffff');
    const row = gunSkinCharForIndex(wi).repeat(GUN_SKIN_PIX_COUNT);
    for (let i = 0; i < n; i++) skin.pixels.push(row);
    return skin;
}
function gunSkinDefaultPixels(gunId) {
    // Original gun ke rang (har part ke pixels = us part ka default colour).
    const def = GUN_SKIN_DEFS[gunId];
    if (!def) return gunSkinBlankPixels(gunId);
    const skin = { gunId, custom: [], pixels: [] };
    def.parts.forEach((col) => {
        const idx = gunSkinColorIndex(skin, gunSkinCssHex(col));
        skin.pixels.push(gunSkinCharForIndex(idx).repeat(GUN_SKIN_PIX_COUNT));
    });
    return skin;
}
function gunSkinGetPixelHex(skin, partIdx, pxIdx) {
    if (!skin || !Array.isArray(skin.pixels) || !skin.pixels[partIdx]) return '#ffffff';
    const ch = skin.pixels[partIdx][pxIdx];
    if (ch === undefined) return '#ffffff';
    return gunSkinIndexColor(skin, gunSkinIndexForChar(ch));
}
function gunSkinSetPixel(skin, partIdx, pxIdx, hexCss) {
    if (!skin || !Array.isArray(skin.pixels) || !skin.pixels[partIdx]) return false;
    if (partIdx < 0 || partIdx >= skin.pixels.length || pxIdx < 0 || pxIdx >= GUN_SKIN_PIX_COUNT) return false;
    const idx = gunSkinColorIndex(skin, hexCss);
    const row = skin.pixels[partIdx];
    skin.pixels[partIdx] = row.substring(0, pxIdx) + gunSkinCharForIndex(idx) + row.substring(pxIdx + 1);
    return true;
}
// Purani skin (colors: [hex per part]) ko pixel format me badlo.
function gunSkinMigrate(skin) {
    if (!skin || !skin.gunId || !GUN_SKIN_DEFS[skin.gunId]) return null;
    if (Array.isArray(skin.pixels) && skin.pixels.length === GUN_SKIN_DEFS[skin.gunId].parts.length) {
        if (!Array.isArray(skin.custom)) skin.custom = [];
        return skin;
    }
    const out = { id: skin.id, gunId: skin.gunId, name: skin.name || (GUN_SKIN_DEFS[skin.gunId].name + ' Skin'), custom: [], pixels: [] };
    const cols = Array.isArray(skin.colors) ? skin.colors : GUN_SKIN_DEFS[skin.gunId].parts;
    GUN_SKIN_DEFS[skin.gunId].parts.forEach((defCol, i) => {
        const col = (cols[i] !== undefined) ? cols[i] : defCol;
        const idx = gunSkinColorIndex(out, gunSkinCssHex(col));
        out.pixels.push(gunSkinCharForIndex(idx).repeat(GUN_SKIN_PIX_COUNT));
    });
    return out;
}
function gunSkinKey() { return (typeof skinAccountId !== 'undefined' && skinAccountId) ? ('pointerx_gunskins_' + skinAccountId) : 'pointerx_gunskins_v1'; }
function gunSkinEquippedKey() { return (typeof skinAccountId !== 'undefined' && skinAccountId) ? ('pointerx_gunskin_equipped_' + skinAccountId) : 'pointerx_gunskin_equipped_v1'; }
function getGunSkins() {
    try {
        const raw = localStorage.getItem(gunSkinKey());
        if (!raw) return [];
        const arr = JSON.parse(raw);
        if (!Array.isArray(arr)) return [];
        const out = [];
        arr.forEach((s) => {
            if (!s || !s.id || !s.gunId || !GUN_SKIN_DEFS[s.gunId]) return;
            const m = gunSkinMigrate(s);
            if (m) out.push(m);
        });
        return out;
    } catch (e) { return []; }
}
function saveGunSkin(gunId, name, skin) {
    const skins = getGunSkins();
    const id = 'gunskin_' + Date.now().toString(36) + Math.floor(Math.random() * 1000).toString(36);
    const toSave = {
        id, gunId,
        name: (name || GUN_SKIN_DEFS[gunId].name + ' Skin').slice(0, 30),
        custom: Array.isArray(skin.custom) ? skin.custom.slice() : [],
        pixels: Array.isArray(skin.pixels) ? skin.pixels.slice() : []
    };
    skins.push(toSave);
    try { localStorage.setItem(gunSkinKey(), JSON.stringify(skins)); } catch (e) {}
    return id;
}
function removeGunSkin(id) {
    const skins = getGunSkins().filter((s) => s.id !== id);
    try { localStorage.setItem(gunSkinKey(), JSON.stringify(skins)); } catch (e) {}
    // Equipped thi to unequip karo.
    try {
        const eq = getEquippedGunSkins();
        let changed = false;
        Object.keys(eq).forEach((g) => { if (eq[g] === id) { delete eq[g]; changed = true; } });
        if (changed) { localStorage.setItem(gunSkinEquippedKey(), JSON.stringify(eq)); try { sendMyGunSkinsToServer(); } catch (e) {} }
    } catch (e) {}
}
function getEquippedGunSkins() {
    try {
        const raw = localStorage.getItem(gunSkinEquippedKey());
        if (!raw) return {};
        const o = JSON.parse(raw);
        return (o && typeof o === 'object') ? o : {};
    } catch (e) { return {}; }
}
function setEquippedGunSkin(gunId, skinId) {
    try {
        const eq = getEquippedGunSkins();
        if (skinId) eq[gunId] = skinId; else delete eq[gunId];
        localStorage.setItem(gunSkinEquippedKey(), JSON.stringify(eq));
    } catch (e) {}
}
function gunSkinCssHex(n) { return '#' + ('000000' + (n >>> 0).toString(16)).slice(-6); }
function gunSkinHexNum(s) {
    if (typeof s !== 'string') return 0xffffff;
    const h = s.replace('#', '');
    const v = parseInt(h, 16);
    return isNaN(v) ? 0xffffff : v;
}

// 🎨 GUN PAINTER — 3D white model + UV canvas + 3x3 brush + PUBLISH.
// Gun ke parts (mesh order) — builder se fresh group banao, har mesh ka
// material clone karo (taake ek part rangne se baaki na rangen), sab white.
function gunPainterBuildGun(gunId) {
    let g = null;
    try {
        if (gunId === 'ar9') g = buildAR9Gun();
        else if (gunId === 'vita') g = buildVitaSniper();
        else if (gunId === 'revolver') g = buildRevolver();
        else if (gunId === 'pistol') {
            g = new THREE.Group();
            const slide = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.34), new THREE.MeshStandardMaterial({ color: 0x1a1a1a }));
            g.add(slide);
            const grip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.2, 0.1), new THREE.MeshStandardMaterial({ color: 0x222222 }));
            grip.position.set(0, -0.13, 0.14); grip.rotation.x = 0.25;
            g.add(grip);
            const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.12), new THREE.MeshStandardMaterial({ color: 0x111111 }));
            barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 0.02, -0.2);
            g.add(barrel);
        } else if (gunId === 'knife') {
            // createKnife() wali geometry (centred, bina camera transform).
            g = new THREE.Group();
            const gripMat = new THREE.MeshStandardMaterial({ color: 0x161616, roughness: 0.75 });
            const gripPanelMat = new THREE.MeshStandardMaterial({ color: 0x2e2e2e, roughness: 0.6 });
            const pommelMat = new THREE.MeshStandardMaterial({ color: 0x0d0d0d, roughness: 0.5 });
            const darkSteel = new THREE.MeshStandardMaterial({ color: 0x4a4a4a, roughness: 0.25, metalness: 0.7 });
            const bladeSteel = new THREE.MeshStandardMaterial({ color: 0xb9c9de, roughness: 0.15, metalness: 0.8 });
            const fullerMat = new THREE.MeshStandardMaterial({ color: 0x6a7480, roughness: 0.3, metalness: 0.7 });
            const edgeSteel = new THREE.MeshStandardMaterial({ color: 0xe8eef5, roughness: 0.1, metalness: 0.85 });
            const handle = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.06, 0.22), gripMat);
            g.add(handle);
            for (let s = 0; s < 3; s++) {
                for (const sx of [-1, 1]) {
                    const seg = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.05, 0.05), gripPanelMat);
                    seg.position.set(sx * 0.0295, 0, -0.07 + s * 0.07);
                    g.add(seg);
                }
            }
            const pommel = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.03, 20), pommelMat);
            pommel.rotation.x = Math.PI / 2; pommel.position.set(0, 0, 0.125);
            g.add(pommel);
            const guard = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.025, 0.04), new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.4 }));
            guard.position.set(0, 0, -0.12);
            g.add(guard);
            const ring = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.008, 8, 24), darkSteel);
            ring.position.set(0, 0.01, -0.145);
            g.add(ring);
            const blade = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.014, 0.5), bladeSteel);
            blade.position.set(0, 0.01, -0.39);
            g.add(blade);
            const fuller = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.004, 0.4), fullerMat);
            fuller.position.set(0, 0.014, -0.39);
            g.add(fuller);
            const edge = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.008, 0.5), edgeSteel);
            edge.position.set(0, 0.004, -0.39);
            g.add(edge);
            for (let i = 0; i < 7; i++) {
                const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.02, 0.024), darkSteel);
                tooth.position.set(0, 0.024, -0.2 - i * 0.04);
                g.add(tooth);
            }
            const tip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.014, 0.16), bladeSteel);
            tip.position.set(0, 0.016, -0.69); tip.rotation.x = -0.38;
            g.add(tip);
        }
    } catch (e) { g = null; }
    return g;
}
// 🎨 GUN SKIN PAINTER panel (QUEST section).
function openGunSkinPainter() {
    return; // GUN SKIN EDITOR hata diya (Jimmy) — painter kabhi nahi khulega.
    const overlay = document.getElementById('name-overlay');
    if (!overlay || document.getElementById('gun-painter-panel')) return;
    if (typeof inventoryOpen !== 'undefined' && inventoryOpen) { try { closeInventory(); } catch (e) {} }
    if (typeof storeOpen !== 'undefined' && storeOpen) { try { closeStore(); } catch (e) {} }
    if (typeof friendsOpen !== 'undefined' && friendsOpen) { try { closeFriends(); } catch (e) {} }
    if (typeof playSettingsOpen !== 'undefined' && playSettingsOpen) { try { closePlaySettings(); } catch (e) {} }
    gunPainterOpen = true;
    gunPainterGun = 'ar9';
    gunPainterSkin = gunSkinBlankPixels('ar9');
    gunPainterColor = '#ff0000';
    gunPainterEraser = false;
    const gunBtns = Object.keys(GUN_SKIN_DEFS).map((id) => `<button class="gun-painter-gun-btn" data-gun="${id}" style="flex:1;padding:8px;font-size:12px;font-weight:900;background:${id === 'ar9' ? '#2a6cff' : '#334155'};color:white;border:none;border-radius:6px;cursor:pointer;">${GUN_SKIN_DEFS[id].name}</button>`).join('');
    const palette = SKIN_PALETTE.map((c) => `<button class="gun-painter-color-btn" data-color="${c}" style="width:22px;height:22px;background:${c};border:2px solid #555;border-radius:4px;cursor:pointer;padding:0;" title="${c}"></button>`).join('');
    const panel = document.createElement('div');
    panel.id = 'gun-painter-panel';
    const gp = getCenteredPanelPos('gunpainter', 1021, 704); // 🎨 Beech me khule (QUESTS / gun painter).
    panel.style.cssText = 'position:absolute;left:' + gp.left + 'px;top:' + gp.top + 'px;width:' + gp.width + 'px;height:' + gp.height + 'px;max-width:96vw;max-height:94vh;background:rgba(8,16,60,0.98);padding:14px;overflow-y:auto;z-index:20;color:white;font-family:monospace;box-sizing:border-box;';
    panel.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;">
            <div style="font-size:16px;font-weight:900;color:#00ffcc;">🎨 GUN SKIN PAINTER</div>
            <button id="gun-painter-close-btn" style="background:#222;color:#fff;border:1px solid #444;width:28px;height:28px;border-radius:4px;font-weight:bold;cursor:pointer;">✕</button>
        </div>
        <div style="font-size:11px;color:#aaa;margin-top:6px;line-height:1.5;">This is the gun <b>white (shadow-type) model</b> — paint on it to make a skin. Every part is <b>16x16 pixels</b>, so you can add detail (lines, patterns, camo). The brush is a <b>3x3 pixel box</b>: a box shows on the model, fill color inside it. You can also paint with the 3x3 box on the UV image (grid below). Press PUBLISH and the skin goes to your <b>inventory</b> — other players will also see your gun skin.</div>
        <div style="display:flex;gap:6px;margin-top:10px;">${gunBtns}</div>
        <div style="display:flex;gap:12px;margin-top:12px;flex-wrap:wrap;">
            <div style="flex:1;min-width:300px;">
                <div style="font-size:12px;font-weight:bold;color:#00ffcc;">3D MODEL — drag = rotate • click = paint</div>
                <div style="position:relative;">
                <canvas id="gun-painter-3d" width="460" height="300" style="width:100%;max-width:460px;height:300px;background:#0a1230;border:1px solid #444;border-radius:8px;margin-top:6px;cursor:crosshair;display:block;"></canvas>
                <div id="gun-painter-3d-debug" style="position:absolute;left:6px;top:10px;max-width:440px;background:rgba(0,0,0,0.75);color:#ffe600;font-size:11px;line-height:1.5;padding:6px 8px;border-radius:6px;pointer-events:none;white-space:pre-wrap;"></div>
                </div>
                <div style="font-size:11px;color:#aaa;margin-top:4px;">Part: <span id="gun-painter-part-name" style="color:#00ffcc;"></span> <span id="gun-painter-model-status" style="color:#ffc400;"></span></div>
            </div>
            <div style="flex:1;min-width:260px;">
                <div style="font-size:12px;font-weight:bold;color:#00ffcc;">UV IMAGE — 3x3 box brush (click/drag = paint)</div>
                <canvas id="gun-painter-uv" style="background:#111;border:1px solid #444;border-radius:8px;margin-top:6px;cursor:crosshair;display:block;"></canvas>
                <div style="font-size:11px;color:#aaa;margin-top:4px;">Every cell = one gun part (16x16 pixels). The pixels under the 3x3 box get colored — for detail you can also color one pixel at a time.</div>
            </div>
        </div>
        <div style="font-size:12px;font-weight:bold;color:#00ffcc;margin-top:12px;">COLOR</div>
        <div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:6px;">${palette}</div>
        <div style="display:flex;gap:6px;margin-top:8px;align-items:center;">
            <input type="color" id="gun-painter-custom-color" value="${gunPainterColor}" style="width:36px;height:28px;padding:0;border:1px solid #444;background:#111;cursor:pointer;">
            <button id="gun-painter-eraser-btn" style="padding:6px 10px;font-size:11px;font-weight:bold;background:#334155;color:white;border:none;border-radius:4px;cursor:pointer;">ERASER</button>
            <span id="gun-painter-color-preview" style="display:inline-block;width:22px;height:22px;border:2px solid #555;border-radius:4px;background:${gunPainterColor};vertical-align:middle;"></span>
            <span style="font-size:11px;color:#aaa;">Brush: <b style="color:#fff;">3x3 px</b></span>
        </div>
        <div style="display:flex;gap:6px;margin-top:12px;">
            <input id="gun-painter-name" type="text" maxlength="30" placeholder="Skin name (e.g. Red Dragon)" style="flex:1;padding:10px;font-size:13px;border-radius:6px;border:1px solid #444;background:#111;color:#fff;box-sizing:border-box;">
        </div>
        <button id="gun-painter-publish-btn" style="width:100%;padding:12px;margin-top:10px;font-size:14px;font-weight:900;background:#ffc400;color:#111;border:none;border-radius:8px;cursor:pointer;">📤 PUBLISH SKIN → INVENTORY</button>
        <div style="display:flex;gap:6px;margin-top:8px;">
            <button id="gun-painter-reset-btn" style="flex:1;padding:8px;font-size:12px;font-weight:bold;background:#334155;color:white;border:none;border-radius:6px;cursor:pointer;">RESET SKIN</button>
            <button id="gun-painter-white-btn" style="flex:1;padding:8px;font-size:12px;font-weight:bold;background:#334155;color:white;border:none;border-radius:6px;cursor:pointer;">ALL WHITE</button>
        </div>
        <div id="gun-painter-status" style="min-height:16px;font-size:12px;color:#00ffcc;margin-top:8px;"></div>`;
    overlay.appendChild(panel);
    try { themeLobbyPanel(panel); showPanelBackdrop(); } catch (e) {} // 🎨 Realistic theme + beech me + backdrop.
    // Resize — panel chhota/bara ho to 3D canvas bhi (inspect popup jaisa).
    try {
        if (typeof ResizeObserver !== 'undefined') {
            gunPainterResizeObs = new ResizeObserver(() => { gunPainterRender(); });
            const c3 = document.getElementById('gun-painter-3d');
            if (c3 && c3.parentElement) gunPainterResizeObs.observe(c3.parentElement);
        }
    } catch (e) {}
    // Gun selector.
    panel.querySelectorAll('.gun-painter-gun-btn').forEach((b) => {
        b.addEventListener('click', () => {
            gunPainterGun = b.dataset.gun;
            gunPainterSkin = gunSkinBlankPixels(gunPainterGun);
            panel.querySelectorAll('.gun-painter-gun-btn').forEach((x) => { x.style.background = (x.dataset.gun === gunPainterGun) ? '#2a6cff' : '#334155'; });
            try { gunPainterBuildModel(); gunPainterDrawUV(); gunPainterRenderSoon(); } catch (e) {}
        });
    });
    // Palette + custom colour + eraser.
    panel.querySelectorAll('.gun-painter-color-btn').forEach((b) => {
        b.addEventListener('click', () => { gunPainterColor = b.dataset.color; gunPainterEraser = false; gunPainterUpdateColorPreview(); });
    });
    const customColor = document.getElementById('gun-painter-custom-color');
    if (customColor) customColor.addEventListener('input', () => { gunPainterColor = customColor.value; gunPainterEraser = false; gunPainterUpdateColorPreview(); });
    const eraserBtn = document.getElementById('gun-painter-eraser-btn');
    if (eraserBtn) eraserBtn.addEventListener('click', () => { gunPainterEraser = !gunPainterEraser; gunPainterUpdateColorPreview(); });
    document.getElementById('gun-painter-publish-btn').addEventListener('click', gunPainterPublish);
    document.getElementById('gun-painter-reset-btn').addEventListener('click', () => {
        gunPainterSkin = gunSkinDefaultPixels(gunPainterGun);
        try { gunPainterApplyPixels(); gunPainterDrawUV(); gunPainterRenderSoon(); } catch (e) {}
    });
    document.getElementById('gun-painter-white-btn').addEventListener('click', () => {
        gunPainterSkin = gunSkinBlankPixels(gunPainterGun);
        try { gunPainterApplyPixels(); gunPainterDrawUV(); gunPainterRenderSoon(); } catch (e) {}
    });
    document.getElementById('gun-painter-close-btn').addEventListener('click', closeGunSkinPainter);
    try { gunPainterBuildModel(); gunPainterDrawUV(); gunPainterRenderSoon(); } catch (e) {}
    gunPainterUpdateColorPreview();
}
function gunPainterUpdateColorPreview() {
    const p = document.getElementById('gun-painter-color-preview');
    if (p) p.style.background = gunPainterEraser ? '#ffffff' : gunPainterColor;
    const eb = document.getElementById('gun-painter-eraser-btn');
    if (eb) eb.style.background = gunPainterEraser ? '#00aa66' : '#334155';
}
function closeGunSkinPainter() {
    const panel = document.getElementById('gun-painter-panel');
    if (panel) panel.remove();
    gunPainterOpen = false;
    try { hidePanelBackdrop(); } catch (e) {} // 🎨 Backdrop band karo.
    try { if (gunPainterResizeObs) { gunPainterResizeObs.disconnect(); gunPainterResizeObs = null; } } catch (e) {}
    try { if (gunPainterRenderer) { gunPainterRenderer.dispose(); } } catch (e) {}
    gunPainterRenderer = null; gunPainterScene = null; gunPainterCamera = null;
    gunPainterGroup = null; gunPainterMeshes = []; gunPainterBrush = null;
}
// 3D model — white (shadow-type) gun, drag = ghumao, click = paint part.
function gunPainterBuildModel() {
    const canvas = document.getElementById('gun-painter-3d');
    if (!canvas) { gunPainterDebug('DEBUG: canvas NOT found'); return; }
    try {
        if (!gunPainterRenderer) {
            try {
            gunPainterRenderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
            } catch (re) { gunPainterDebug('DEBUG: renderer FAIL: ' + (re && re.message ? re.message : re)); throw re; }
            gunPainterRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
            try { gunPainterRenderer.setSize(canvas.width || 460, canvas.height || 300, false); } catch (e) {}
            gunPainterScene = new THREE.Scene();
            gunPainterScene.background = new THREE.Color(0x0a1230);
            gunPainterCamera = new THREE.PerspectiveCamera(45, 460 / 300, 0.01, 100);
            gunPainterCamera.position.set(0.7, 0.35, 0.9);
            gunPainterCamera.lookAt(0, 0, 0);
            const amb = new THREE.AmbientLight(0xffffff, 0.9);
            gunPainterScene.add(amb);
            const dir = new THREE.DirectionalLight(0xffffff, 1.2);
            dir.position.set(1, 2, 1.5);
            gunPainterScene.add(dir);
            gunPainterRaycaster = new THREE.Raycaster();
            // 3x3 pixel box marker (model par brush) — 9 chhote squares.
            gunPainterBrush = new THREE.Group();
            const bm = new THREE.MeshBasicMaterial({ color: 0x00ffcc, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthTest: false });
            for (let i = 0; i < 3; i++) {
                for (let j = 0; j < 3; j++) {
                    const sq = new THREE.Mesh(new THREE.PlaneGeometry(0.012, 0.012), bm);
                    sq.position.set((i - 1) * 0.014, (j - 1) * 0.014, 0);
                    gunPainterBrush.add(sq);
                }
            }
            gunPainterBrush.visible = false;
            gunPainterScene.add(gunPainterBrush);
            // Mouse: drag = rotate, click = paint, hover = 3x3 box.
            canvas.addEventListener('mousedown', gunPainter3DMouseDown);
            canvas.addEventListener('mousemove', gunPainter3DMouseMove);
            canvas.addEventListener('mouseup', gunPainter3DMouseUp);
            canvas.addEventListener('mouseleave', () => { if (gunPainterBrush) gunPainterBrush.visible = false; gunPainterDrag = null; });
        }
        if (gunPainterGroup) { gunPainterScene.remove(gunPainterGroup); gunPainterGroup = null; gunPainterMeshes = []; }
        let g = null;
        try { g = gunPainterBuildGun(gunPainterGun); } catch (ge) { gunPainterDebug('DEBUG: gun build FAIL: ' + (ge && ge.message ? ge.message : ge)); return; }
        if (!g) { gunPainterDebug('DEBUG: gun NULL (' + gunPainterGun + ') — buildGun returned null'); return; }
        gunPainterGroup = g;
        // Har mesh ka material MeshBasicMaterial se badlo (painter preview
        // sirf — flat rang, light/metalness ki zaroorat nahi, gun hamesha
        // dikhegi). Asli game ki gun ka material nahi badalta.
        g.traverse((c) => {
            if (c.isMesh) {
                try {
                    const col = (c.material && c.material.color && typeof c.material.color.getHex === 'function') ? c.material.color.getHex() : 0xffffff;
                    c.material = new THREE.MeshBasicMaterial({ color: col });
                } catch (e) {}
                c.userData.gunPartIndex = gunPainterMeshes.length;
                gunPainterMeshes.push(c);
            }
        });
        // Centre karo (gun ke size ke hisab se camera distance). Box3 na
        // mile to fixed camera (gun ~1.5 lambi hoti hai, ye frame karta hai).
        let _camOk = false;
        try {
            if (typeof THREE.Box3 === 'function') {
                const box = new THREE.Box3().setFromObject(g);
                const centre = box.getCenter(new THREE.Vector3());
                g.position.sub(centre);
                const size = box.getSize(new THREE.Vector3());
                const maxDim = Math.max(size.x, size.y, size.z) || 0.5;
                if (isFinite(maxDim) && maxDim > 0) {
                    gunPainterCamera.position.set(0.7 * maxDim * 1.6, 0.35 * maxDim * 1.6, 0.9 * maxDim * 1.6);
                    gunPainterCamera.lookAt(0, 0, 0);
                    _camOk = true;
                }
            }
        } catch (e) {}
        if (!_camOk) {
            try { g.position.set(0, 0, 0); gunPainterCamera.position.set(1.1, 0.55, 1.4); gunPainterCamera.lookAt(0, 0, 0); } catch (e) {}
        }
        gunPainterScene.add(g);
        gunPainterApplyPixels();
        // Layout settle hone ke baad render karo (inspect popup jaisa) —
        // turant render karne se canvas khaali dikhta tha.
        try { gunPainterRenderSoon(); } catch (e) { gunPainterRender(); }
        try {
            const n = (gunPainterScene && gunPainterScene.children) ? gunPainterScene.children.length : -1;
            gunPainterDebug('DEBUG OK: gun=' + gunPainterGun + ' parts=' + gunPainterMeshes.length + ' sceneChildren=' + n + ' renderer=' + (!!gunPainterRenderer) + ' canvas=' + canvas.clientWidth + 'x' + canvas.clientHeight);
        } catch (e) {}
        try {
            const st = document.getElementById('gun-painter-model-status');
            if (st) st.textContent = '• Model: ' + GUN_SKIN_DEFS[gunPainterGun].name + ' (' + gunPainterMeshes.length + ' parts)';
        } catch (e) {}
    } catch (e) {
        gunPainterDebug('DEBUG: buildModel FAIL: ' + (e && e.message ? e.message : e));
    }
}
function gunSkinSetMatColor(mat, hex) {
    if (!mat) return;
    try {
        if (mat.color && typeof mat.color.set === 'function') mat.color.set(hex);
        else mat.color = hex;
    } catch (e) {}
}
// Ek mesh ko us part ke pixels ka canvas texture lagao (detailing 3D par dikhe).
// Material clone karo (shared material na range), colour white karo (taake
// texture ke rang sahi dikhen), map = 16x16 canvas texture.
// ⚠️ Model gayab na ho: texture fail ho to SOLID colour fallback (part ka
// pehla pixel) — gun hamesha dikhe. Painted skin = low metalness (warna
// metal env-map ke bina kaala dikhta hai aur gun gayab lagti hai).
function gunSkinApplyPixelsToMesh(mesh, skin, partIdx) {
    if (!mesh || !mesh.material || !skin) return;
    const fallbackHex = gunSkinGetPixelHex(skin, partIdx, 0);
    try {
        if (!mesh.userData.gunSkinCloned) {
            mesh.material = mesh.material.clone();
            mesh.userData.gunSkinCloned = true;
        }
        // Painter me MeshBasicMaterial hai (flat) — metalness/roughness
        // ki zaroorat nahi. Game ki gun (MeshStandardMaterial) par bhi
        // painted skin = low metalness (warna kaali dikhegi).
        try { if (typeof mesh.material.metalness === 'number') mesh.material.metalness = 0.1; } catch (e) {}
        try { if (typeof mesh.material.roughness === 'number') mesh.material.roughness = 0.65; } catch (e) {}
        let cv = mesh.userData.gunSkinCanvas;
        let tex = mesh.userData.gunSkinTexture;
        if (!cv) {
            cv = document.createElement('canvas');
            cv.width = GUN_SKIN_PIX; cv.height = GUN_SKIN_PIX;
            mesh.userData.gunSkinCanvas = cv;
            if (typeof THREE !== 'undefined' && THREE.CanvasTexture) {
                tex = new THREE.CanvasTexture(cv);
                if (typeof THREE.NearestFilter !== 'undefined') {
                    tex.magFilter = THREE.NearestFilter;
                    tex.minFilter = THREE.NearestFilter;
                }
                mesh.userData.gunSkinTexture = tex;
            }
        }
        const ctx = (cv && typeof cv.getContext === 'function') ? cv.getContext('2d') : null;
        let drew = false;
        if (ctx) {
            for (let py = 0; py < GUN_SKIN_PIX; py++) {
                for (let px = 0; px < GUN_SKIN_PIX; px++) {
                    ctx.fillStyle = gunSkinGetPixelHex(skin, partIdx, py * GUN_SKIN_PIX + px);
                    ctx.fillRect(px, py, 1, 1);
                }
            }
            drew = true;
        }
        if (tex && drew) {
            mesh.material.map = tex;
            tex.needsUpdate = true;
            gunSkinSetMatColor(mesh.material, 0xffffff);
        } else {
            // Texture nahi bani — solid colour (gun phir bhi dikhe).
            mesh.material.map = null;
            gunSkinSetMatColor(mesh.material, gunSkinHexNum(fallbackHex));
        }
        if (mesh.material) mesh.material.needsUpdate = true;
        mesh.visible = true;
    } catch (e) {
        // Kuch bhi fail ho to solid colour (gun gayab na ho).
        try {
            mesh.material.map = null;
            gunSkinSetMatColor(mesh.material, gunSkinHexNum(fallbackHex));
            if (mesh.material) mesh.material.needsUpdate = true;
            mesh.visible = true;
        } catch (e2) {}
    }
}
// Painter ke 3D model par draft skin ke pixels lagao.
function gunPainterApplyPixels() {
    if (!gunPainterMeshes || !gunPainterSkin) return;
    gunPainterMeshes.forEach((m, i) => {
        gunSkinApplyPixelsToMesh(m, gunPainterSkin, i);
    });
}
// Inspect popup ki tarah: canvas ke ASLI size (clientWidth/Height) se
// renderer set karo, camera aspect update karo, phir render karo.
// (Synchronous render layout settle hone se pehle ho jata tha — is liye
// model gayab dikhta tha.)
function gunPainterRender() {
    if (!gunPainterRenderer || !gunPainterScene || !gunPainterCamera) return;
    try {
        if (gunPainterGroup) {
            gunPainterGroup.rotation.y = gunPainterYaw;
            gunPainterGroup.rotation.x = gunPainterPitch;
        }
        const canvas = document.getElementById('gun-painter-3d');
        if (canvas) {
            const w = Math.max(50, canvas.clientWidth || canvas.width || 460);
            const h = Math.max(50, canvas.clientHeight || canvas.height || 300);
            try { gunPainterRenderer.setSize(w, h, false); } catch (e) {}
            try { gunPainterCamera.aspect = w / h; gunPainterCamera.updateProjectionMatrix(); } catch (e) {}
        }
        gunPainterRenderer.render(gunPainterScene, gunPainterCamera);
    } catch (e) {}
}
// Debug overlay — 3D model kahan fail hua, canvas par dikhaye.
function gunPainterDebug(msg) {
    try {
        const d = document.getElementById('gun-painter-3d-debug');
        if (d) d.textContent = msg;
    } catch (e) {}
}
// Layout settle hone ke baad render karo (inspect popup jaisa).
function gunPainterRenderSoon() {
    try { requestAnimationFrame(() => { gunPainterRender(); }); } catch (e) { gunPainterRender(); }
}
function gunPainter3DRaycast(e) {
    const canvas = document.getElementById('gun-painter-3d');
    if (!canvas || !gunPainterRaycaster || !gunPainterCamera || !gunPainterMeshes.length) return null;
    const rect = canvas.getBoundingClientRect();
    const mx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const my = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    gunPainterRaycaster.setFromCamera({ x: mx, y: my }, gunPainterCamera);
    const hits = gunPainterRaycaster.intersectObjects(gunPainterMeshes, false);
    if (!hits.length) return null;
    return hits[0];
}
function gunPainter3DMouseDown(e) {
    gunPainterDrag = { x: e.clientX, y: e.clientY, yaw: gunPainterYaw, pitch: gunPainterPitch, moved: false };
    const hit = gunPainter3DRaycast(e);
    if (hit && hit.object) {
        const idx = hit.object.userData.gunPartIndex;
        if (typeof idx === 'number') {
            const u = (hit.uv && typeof hit.uv.x === 'number') ? hit.uv.x : 0.5;
            const v = (hit.uv && typeof hit.uv.y === 'number') ? hit.uv.y : 0.5;
            gunPainterPaintPart(idx, u, v);
        }
    }
}
function gunPainter3DMouseMove(e) {
    if (gunPainterDrag) {
        const dx = e.clientX - gunPainterDrag.x, dy = e.clientY - gunPainterDrag.y;
        if (Math.abs(dx) + Math.abs(dy) > 3) gunPainterDrag.moved = true;
        gunPainterYaw = gunPainterDrag.yaw + dx * 0.01;
        gunPainterPitch = Math.max(-1.2, Math.min(1.2, gunPainterDrag.pitch + dy * 0.008));
        try { gunPainterRender(); } catch (err) {}
    }
    // 3x3 box marker — model ki surface par (hover point + normal).
    const hit = gunPainter3DRaycast(e);
    const nameEl = document.getElementById('gun-painter-part-name');
    if (hit && hit.object && gunPainterBrush) {
        gunPainterBrush.visible = true;
        gunPainterBrush.position.copy(hit.point);
        // Surface normal ki taraf face karo (camera ki taraf bhi theek hai).
        try { gunPainterBrush.lookAt(gunPainterCamera.position); } catch (err) {}
        if (nameEl) nameEl.textContent = 'Part ' + (hit.object.userData.gunPartIndex + 1) + ' / ' + gunPainterMeshes.length;
    } else {
        if (gunPainterBrush) gunPainterBrush.visible = false;
        if (nameEl) nameEl.textContent = '';
    }
    try { gunPainterRender(); } catch (err) {}
}
function gunPainter3DMouseUp(e) {
    if (gunPainterDrag && !gunPainterDrag.moved) {
        const hit = gunPainter3DRaycast(e);
        if (hit && hit.object) {
            const idx = hit.object.userData.gunPartIndex;
            if (typeof idx === 'number') {
                const u = (hit.uv && typeof hit.uv.x === 'number') ? hit.uv.x : 0.5;
                const v = (hit.uv && typeof hit.uv.y === 'number') ? hit.uv.y : 0.5;
                gunPainterPaintPart(idx, u, v);
            }
        }
    }
    gunPainterDrag = null;
}
// Ek part ke pixels rang do — 3x3 box (UV point ke aas-paas).
// u,v = hit UV (0-1). Canvas texture flipY hai, is liye row = (1-v)*16.
function gunPainterPaintPart(idx, u, v) {
    if (!gunPainterSkin || idx < 0 || idx >= gunPainterSkin.pixels.length) return;
    const px = Math.max(0, Math.min(GUN_SKIN_PIX - 1, Math.floor((u === undefined ? 0.5 : u) * GUN_SKIN_PIX)));
    const py = Math.max(0, Math.min(GUN_SKIN_PIX - 1, Math.floor((1 - (v === undefined ? 0.5 : v)) * GUN_SKIN_PIX)));
    gunPainterPaintPixels(idx, px, py);
}
// 3x3 pixel box paint karo (part ke pixels me).
function gunPainterPaintPixels(partIdx, cx, cy) {
    if (!gunPainterSkin) return;
    const col = gunPainterEraser ? gunSkinCssHex(GUN_SKIN_DEFS[gunPainterGun].parts[partIdx]) : gunPainterColor;
    for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
            const px = cx + dx, py = cy + dy;
            if (px < 0 || px >= GUN_SKIN_PIX || py < 0 || py >= GUN_SKIN_PIX) continue;
            gunSkinSetPixel(gunPainterSkin, partIdx, py * GUN_SKIN_PIX + px, col);
        }
    }
    try {
        const m = gunPainterMeshes[partIdx];
        if (m) gunSkinApplyPixelsToMesh(m, gunPainterSkin, partIdx);
        gunPainterDrawUV();
        gunPainterRender();
    } catch (e) {}
}
// UV canvas — har cell = gun ka ek part (16x16 pixels, detailing ke liye).
function gunPainterDrawUV() {
    const canvas = document.getElementById('gun-painter-uv');
    if (!canvas || !gunPainterSkin) return;
    const n = gunPainterSkin.pixels.length;
    const cols = GUN_SKIN_UV_COLS, cell = GUN_SKIN_UV_CELL;
    const rows = Math.ceil(n / cols);
    canvas.width = cols * cell;
    canvas.height = rows * cell;
    canvas.style.width = canvas.width + 'px';
    canvas.style.height = canvas.height + 'px';
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#111111';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const pxSize = cell / GUN_SKIN_PIX;
    for (let i = 0; i < n; i++) {
        const r = Math.floor(i / cols), c = i % cols;
        const x = c * cell, y = r * cell;
        // Part ke 16x16 pixels.
        for (let py = 0; py < GUN_SKIN_PIX; py++) {
            for (let px = 0; px < GUN_SKIN_PIX; px++) {
                ctx.fillStyle = gunSkinGetPixelHex(gunPainterSkin, i, py * GUN_SKIN_PIX + px);
                ctx.fillRect(x + px * pxSize, y + py * pxSize, pxSize, pxSize);
            }
        }
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 1, y + 1, cell - 2, cell - 2);
        // Part number.
        ctx.fillStyle = 'rgba(0,0,0,0.55)';
        ctx.fillRect(x + 2, y + 2, 26, 16);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 12px monospace';
        ctx.fillText('P' + (i + 1), x + 5, y + 14);
    }
    // Mouse events (ek dafa bind karo).
    if (!canvas._gunPainterBound) {
        canvas._gunPainterBound = true;
        canvas.addEventListener('mousedown', (e) => { gunPainterPaintingUV = true; gunPainterUVPaint(e); });
        canvas.addEventListener('mousemove', (e) => {
            gunPainterUVHover(e);
            if (gunPainterPaintingUV) gunPainterUVPaint(e);
        });
        canvas.addEventListener('mouseup', () => { gunPainterPaintingUV = false; });
        canvas.addEventListener('mouseleave', () => { gunPainterPaintingUV = false; gunPainterDrawUV(); });
    }
}
function gunPainterUVCellAt(e) {
    const canvas = document.getElementById('gun-painter-uv');
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const px = (e.clientX - rect.left) * (canvas.width / rect.width);
    const py = (e.clientY - rect.top) * (canvas.height / rect.height);
    return { px, py, cell: GUN_SKIN_UV_CELL, cols: GUN_SKIN_UV_COLS };
}
function gunPainterUVHover(e) {
    // 3x3 box outline (brush) — mouse ke peeche (pixels me).
    const pos = gunPainterUVCellAt(e);
    if (!pos) return;
    gunPainterDrawUV();
    const canvas = document.getElementById('gun-painter-uv');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const pxSize = pos.cell / GUN_SKIN_PIX;
    ctx.strokeStyle = '#00ffcc';
    ctx.lineWidth = 2;
    ctx.strokeRect(pos.px - pxSize * 1.5, pos.py - pxSize * 1.5, pxSize * 3, pxSize * 3);
}
function gunPainterUVPaint(e) {
    const pos = gunPainterUVCellAt(e);
    if (!pos || !gunPainterSkin) return;
    const cell = pos.cell, cols = pos.cols;
    const pxSize = cell / GUN_SKIN_PIX;
    // Mouse kis part + kis pixel par hai?
    const partCol = Math.floor(pos.px / cell), partRow = Math.floor(pos.py / cell);
    const partIdx = partRow * cols + partCol;
    if (partIdx < 0 || partIdx >= gunPainterSkin.pixels.length) return;
    const localX = pos.px - partCol * cell, localY = pos.py - partRow * cell;
    const cx = Math.floor(localX / pxSize), cy = Math.floor(localY / pxSize);
    gunPainterPaintPixels(partIdx, cx, cy);
    // Dobara 3x3 outline dikhao (drawUV ne mita diya).
    const canvas = document.getElementById('gun-painter-uv');
    const ctx = canvas.getContext('2d');
    if (ctx) { ctx.strokeStyle = '#00ffcc'; ctx.lineWidth = 2; ctx.strokeRect(pos.px - pxSize * 1.5, pos.py - pxSize * 1.5, pxSize * 3, pxSize * 3); }
}
// PUBLISH — skin inventory me jati hai.
function gunPainterPublish() {
    const nameInput = document.getElementById('gun-painter-name');
    const status = document.getElementById('gun-painter-status');
    const nm = (nameInput && nameInput.value ? nameInput.value.trim() : '') || (GUN_SKIN_DEFS[gunPainterGun].name + ' Skin');
    if (!gunPainterSkin) return;
    const id = saveGunSkin(gunPainterGun, nm, gunPainterSkin);
    if (id && status) status.textContent = '✅ Skin "' + nm + '" added to your inventory! Check INVENTORY → GUN SKINS.';
    if (nameInput) nameInput.value = '';
}
// 🎨 GUN SKIN EQUIP — skin ke pixels gun ki meshes par lagao (canvas texture).
// Har mesh ka material clone karo (shared material rangne se baaki parts
// bhi rang jate — is liye ek dafa clone karke userData par flag lagao).
function applyGunSkinToGroup(group, skin) {
    if (!group || !skin || !Array.isArray(skin.pixels)) return;
    let i = 0;
    group.traverse((c) => {
        if (!c.isMesh) return;
        const idx = i++;
        if (idx >= skin.pixels.length) return;
        gunSkinApplyPixelsToMesh(c, skin, idx);
    });
}
function gunGroupForSkin(gunId) {
    try {
        if (gunId === 'ar9') return (typeof firstPersonAR9 !== 'undefined' && firstPersonAR9) ? firstPersonAR9 : null;
        if (gunId === 'vita') return (typeof firstPersonVita !== 'undefined' && firstPersonVita) ? firstPersonVita : null;
        if (gunId === 'pistol') return (typeof firstPersonPistolParts !== 'undefined' && firstPersonPistolParts) ? firstPersonPistolParts : null;
        if (gunId === 'revolver') return (typeof firstPersonRevolver !== 'undefined' && firstPersonRevolver) ? firstPersonRevolver : null;
        if (gunId === 'knife') return (typeof knife !== 'undefined' && knife) ? knife : null;
    } catch (e) {}
    return null;
}
function applyGunSkin(gunId, skin) {
    if (!skin) return;
    const g = gunGroupForSkin(gunId);
    if (g) applyGunSkinToGroup(g, skin);
    // Lobby gun (slot 1: AR-9/VITA) bhi rang do.
    try {
        if ((gunId === 'ar9' || gunId === 'vita') && typeof lobbyGunGroup !== 'undefined' && lobbyGunGroup && lobbyGunGroup.children.length) {
            const child = lobbyGunGroup.children[0];
            if (child) applyGunSkinToGroup(child, skin);
        }
    } catch (e) {}
}
function equipGunSkin(gunId, skinId) {
    const skins = getGunSkins();
    const s = skins.find((x) => x.id === skinId && x.gunId === gunId);
    if (!s) return;
    setEquippedGunSkin(gunId, skinId);
    applyGunSkin(gunId, s);
    try { renderInventoryPanel(); } catch (e) {}
    try { sendMyGunSkinsToServer(); } catch (e) {}
    try { lobbyToast('🎨 ' + s.name + ' equipped!'); } catch (e) {}
}
function unequipGunSkin(gunId) {
    setEquippedGunSkin(gunId, null);
    // Default rang wapas (pixel format me).
    const def = gunSkinDefaultPixels(gunId);
    if (def) applyGunSkin(gunId, def);
    try { renderInventoryPanel(); } catch (e) {}
    try { sendMyGunSkinsToServer(); } catch (e) {}
}
// Equipped gun skins dobara lagao (gun rebuild hone ke baad — lobby gun
// rebuild, login, init). Default rang tab jab koi skin equipped nahi.
function applyEquippedGunSkins() {
    const eq = getEquippedGunSkins();
    const skins = getGunSkins();
    Object.keys(GUN_SKIN_DEFS).forEach((gunId) => {
        const skinId = eq[gunId];
        if (skinId) {
            const s = skins.find((x) => x.id === skinId && x.gunId === gunId);
            if (s) { applyGunSkin(gunId, s); return; }
        }
        // Koi skin nahi — default rang (sirf tab jab pehle koi skin lagi ho).
        try {
            const g = gunGroupForSkin(gunId);
            if (g) {
                let hasCloned = false;
                g.traverse((c) => { if (c.isMesh && c.userData.gunSkinCloned) hasCloned = true; });
                if (hasCloned) applyGunSkin(gunId, gunSkinDefaultPixels(gunId));
            }
        } catch (e) {}
    });
}
// Equipped gun skins ka data (server ko bhejne ke liye) — gunId -> skin.
// Sirf equipped skins bhejo (size chhota rahe).
function getEquippedGunSkinData() {
    const eq = getEquippedGunSkins();
    const skins = getGunSkins();
    const out = {};
    Object.keys(eq).forEach((gunId) => {
        const s = skins.find((x) => x.id === eq[gunId] && x.gunId === gunId);
        if (s) out[gunId] = { custom: s.custom || [], pixels: s.pixels || [] };
    });
    return out;
}
// Apni equipped gun skins server ko bhejo (doosre players ko dikhen).
function sendMyGunSkinsToServer() {
    try {
        if (!socket || typeof socket.emit !== 'function') return;
        socket.emit('setGunSkins', getEquippedGunSkinData());
    } catch (e) {}
}
// Inventory preview — skin ke pixels ka chhota UV preview (data URL).
function gunSkinPreviewDataURL(skin) {
    try {
        if (!skin || !Array.isArray(skin.pixels)) return '';
        const c = document.createElement('canvas');
        const cols = GUN_SKIN_UV_COLS;
        const cell = 8; // har pixel 1 screen px, part = 16x16 -> cell 16px; yahan chhota preview
        const rows = Math.ceil(skin.pixels.length / cols);
        c.width = cols * GUN_SKIN_PIX * 2;
        c.height = rows * GUN_SKIN_PIX * 2;
        const ctx = c.getContext('2d');
        if (!ctx) return '';
        ctx.fillStyle = '#0a1a4a'; ctx.fillRect(0, 0, c.width, c.height);
        skin.pixels.forEach((row, i) => {
            const r = Math.floor(i / cols), cc = i % cols;
            for (let py = 0; py < GUN_SKIN_PIX; py++) {
                for (let px = 0; px < GUN_SKIN_PIX; px++) {
                    ctx.fillStyle = gunSkinGetPixelHex(skin, i, py * GUN_SKIN_PIX + px);
                    ctx.fillRect((cc * GUN_SKIN_PIX + px) * 2, (r * GUN_SKIN_PIX + py) * 2, 2, 2);
                }
            }
        });
        return c.toDataURL();
    } catch (e) { return ''; }
}

// 🎒 INVENTORY — built-in skins ki list, click karke equip karo.
// Equip per-account hai (skinCodeKey wali key me save hota hai), is liye
// ek account par equip karne se doosre account par nahi lagta.
let inventoryOpen = false;
function skinPreviewDataURL(skin) {
    // Front view ka chhota preview: head, body, arms, legs.
    try {
        const c = document.createElement('canvas');
        const S = 8;
        c.width = 16 * S; c.height = 28 * S;
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#0a1a4a'; ctx.fillRect(0, 0, c.width, c.height);
        const draw = (part, ox, oy) => {
            const g = skin && skin[part];
            if (!g) return;
            const w = (SKIN_PARTS[part] || {}).w || 0;
            const h = (SKIN_PARTS[part] || {}).h || 0;
            for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
                ctx.fillStyle = g[y * w + x] || '#000000';
                ctx.fillRect((ox + x) * S, (oy + y) * S, S, S);
            }
        };
        draw('head', 4, 0);
        draw('armL', 0, 8); draw('body', 4, 8); draw('armR', 12, 8);
        draw('legL', 4, 18); draw('legR', 8, 18);
        return c.toDataURL();
    } catch (e) { return ''; }
}
function inventoryEquippedId() {
    if (!currentSkin) return 'original';
    try {
        const cur = encodeSkinCode(currentSkin);
        const hit = INVENTORY_SKINS.find((s) => s.code && s.code === cur);
        return hit ? hit.id : '';
    } catch (e) { return ''; }
}
function equipInventorySkin(id) {
    const item = INVENTORY_SKINS.find((s) => s.id === id);
    if (!item) return;
    if (item.code) {
        const skin = decodeSkinCode(item.code);
        if (!skin) { try { lobbyToast('Skin could not be equipped — code is corrupted.'); } catch (e) {} return; }
        currentSkin = cloneSkin(skin);
        try { localStorage.setItem(skinCodeKey(), encodeSkinCode(currentSkin)); } catch (e) {}
    } else {
        // ORIGINAL — koi skin nahi, wapas plain Steve.
        currentSkin = null;
        try { localStorage.removeItem(skinCodeKey()); } catch (e) {}
        try { localStorage.removeItem(SKIN_CODE_KEY); } catch (e) {}
    }
    draftSkin = null;
    // Apply fail ho bhi jaye to equip rukni nahi chahiye — panel refresh
    // aur server ko skin bhejna phir bhi hona chahiye.
    try { applySkinToAll(); } catch (e) {}
    try { renderInventoryPanel(); } catch (e) {}
    // Apni nayi skin server ko bhejo taake doosre players ko dikhe.
    try { sendMySkinToServer(); } catch (e) {}
    try { lobbyToast('Skin equipped: ' + item.name + (item.code ? '' : ' (Original)')); } catch (e) {}
}
// 🎒 INVENTORY GUN EQUIP — gun equip karo to wo us slot ki ho jati hai.
// VITA (slot 1) → AR-9 ki jagah; Revolver (slot 2) → Pistol ki jagah;
// Knife (slot 3) → knife select ho jata hai. Per-account save.
function inventoryGunEquippedId(gun) {
    if (gun.slot === 1) return equippedGun1;
    if (gun.slot === 2) return equippedGun2;
    return 'knife'; // Slot 3 hamesha knife hai.
}
function equipInventoryGun(id) {
    const item = INVENTORY_GUNS.find((s) => s.id === id);
    if (!item) return;
    if (item.slot === 1) {
        equippedGun1 = item.id;
        try { localStorage.setItem(gun1Key(), equippedGun1); } catch (e) {}
        try { stopAutoShotSounds(); } catch (e) {} // AR-9 ki awaz band (VITA semi-auto hai).
    } else if (item.slot === 2) {
        equippedGun2 = item.id;
        try { localStorage.setItem(gun2Key(), equippedGun2); } catch (e) {}
    } else if (item.slot === 3) {
        try { if (typeof switchWeapon === 'function') switchWeapon(3); } catch (e) {}
    }
    try { applyEquippedGuns(); } catch (e) {}
    try { renderInventoryPanel(); } catch (e) {}
    try { lobbyToast('Gun equipped: ' + item.name); } catch (e) {}
}
function openInventory() {
    const overlay = document.getElementById('name-overlay');
    if (!overlay || document.getElementById('inventory-panel')) return;
    if (skinEditorOpen) closeSkinEditor();
    if (storeOpen) closeStore();
    if (friendsOpen) closeFriends();
    if (typeof playSettingsOpen !== 'undefined' && playSettingsOpen) closePlaySettings();
    if (!lobbySteveParts) { try { createLobbyCharacter(); } catch (e) {} }
    const panel = document.createElement('div');
    panel.id = 'inventory-panel';
    // 📍 Position/size — saved layout (pointerx_lobby_pos_inventory) ya baked default.
    // Admin drag/resize kar sakta hai (mod-gated); COPY LAYOUT se code bhej do.
    const ip = getCenteredPanelPos('inventory', 1021, 704); // 🎨 Beech me khule (saved ho to wahi).
    const ipW = Math.max(200, ip.width || 320);
    const ipH = Math.max(200, ip.height || 600);
    panel.style.cssText = 'position:absolute;left:' + ip.left + 'px;top:' + ip.top + 'px;width:' + ipW + 'px;height:' + ipH + 'px;background:rgba(8,16,60,0.98);padding:14px;overflow-y:auto;z-index:20;color:white;font-family:monospace;box-sizing:border-box;';
    panel.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;">
            <div id="inventory-drag-handle" style="font-size:16px;font-weight:900;color:#00ffcc;cursor:move;user-select:none;">INVENTORY</div>
            <button id="inventory-close-btn" style="background:#222;color:#fff;border:1px solid #444;width:28px;height:28px;border-radius:4px;font-weight:bold;cursor:pointer;">✕</button>
        </div>
        <button id="inventory-copy-layout-btn" style="width:100%;margin-top:10px;padding:7px;font-size:12px;font-weight:900;background:#2a6cff;color:white;border:none;border-radius:6px;cursor:pointer;">📋 COPY LAYOUT</button>
        <div style="font-size:11px;color:#aaa;margin-top:6px;line-height:1.5;">Click a skin box to <b>inspect</b> it (view from every side), press EQUIP to wear it. Equip only applies to your account — not to other Google accounts.</div>
        <div id="inventory-list" style="display:flex;flex-direction:column;gap:10px;margin-top:12px;"></div>
        <span id="inventory-resize-handle" style="position:absolute;right:2px;bottom:2px;font-size:13px;color:rgba(255,255,255,0.6);cursor:nwse-resize;user-select:none;">↘</span>
    `;
    overlay.appendChild(panel);
    try { themeLobbyPanel(panel); showPanelBackdrop(); } catch (e) {} // 🎨 Realistic theme + beech me + backdrop.
    // 🖱️📏 Drag + resize — sirf admin (mod) ke liye (andar isLobbyLayoutMod check hai).
    try { makeLobbyPanelDraggable(panel, 'inventory', document.getElementById('inventory-drag-handle')); } catch (e) {}
    try { makeLobbyPanelResizable(panel, 'inventory', document.getElementById('inventory-resize-handle')); } catch (e) {}
    const right = document.getElementById('lobby-right-panel');
    if (right) right.style.display = 'none';
    const card = document.getElementById('lobby-card');
    if (card) card.style.display = 'none';
    inventoryOpen = true;
    renderInventoryPanel();
    document.getElementById('inventory-close-btn').addEventListener('click', closeInventory);
    document.getElementById('inventory-copy-layout-btn').addEventListener('click', () => copyPanelLayout('inventory'));
}
function renderInventoryPanel() {
    const list = document.getElementById('inventory-list');
    if (!list) return;
    const eq = inventoryEquippedId();
    // 📦 SKINS — box type grid (column/row list nahi): har skin ek box
    // (preview upar, naam beech me, EQUIP neeche), ek row me kai boxes.
    const skinsHtml = INVENTORY_SKINS.map((item) => {
        const skin = item.code ? decodeSkinCode(item.code) : defaultSkin();
        const img = skinPreviewDataURL(skin);
        const isEq = eq === item.id;
        return `<div class="inventory-skin-box" data-id="${item.id}" style="display:flex;flex-direction:column;align-items:center;gap:8px;background:rgba(255,255,255,0.06);padding:12px;border-radius:10px;border:1px solid ${isEq ? '#00ffcc' : '#333'};text-align:center;cursor:pointer;">
            <img src="${img}" alt="${item.name}" style="width:64px;height:112px;image-rendering:pixelated;background:#0a1a4a;border-radius:4px;">
            <div style="font-size:13px;font-weight:900;">${item.name}</div>
            <div style="font-size:11px;color:#aaa;">${item.desc}</div>
            <button class="inventory-equip-btn" data-id="${item.id}" ${isEq ? 'disabled' : ''} style="width:100%;margin-top:auto;padding:8px 12px;font-size:11px;font-weight:bold;background:${isEq ? '#00ffcc' : '#2a6cff'};color:${isEq ? '#111' : 'white'};border:none;border-radius:4px;cursor:${isEq ? 'default' : 'pointer'};">${isEq ? 'EQUIPPED' : 'EQUIP'}</button>
        </div>`;
    }).join('');
    // 🎒 GUNS — AR-9 / VITA (slot 1), Pistol / Revolver (slot 2), Knife (slot 3). Box grid (skins jaisi).
    const gunsHtml = INVENTORY_GUNS.map((item) => {
        const isEq = inventoryGunEquippedId(item) === item.id;
        return `<div style="display:flex;flex-direction:column;align-items:center;gap:8px;background:rgba(255,255,255,0.06);padding:12px;border-radius:10px;border:1px solid ${isEq ? '#ffd700' : '#333'};text-align:center;">
            <div style="width:56px;height:56px;display:flex;align-items:center;justify-content:center;font-size:28px;background:${item.color}22;border-radius:4px;border:1px solid ${item.color}55;">${item.icon}</div>
            <div style="font-size:13px;font-weight:900;">${item.name}</div>
            <div style="font-size:11px;color:#aaa;">${item.desc} (Slot ${item.slot})</div>
            <button class="inventory-gun-equip-btn" data-id="${item.id}" ${isEq ? 'disabled' : ''} style="width:100%;margin-top:auto;padding:8px 12px;font-size:11px;font-weight:bold;background:${isEq ? '#ffd700' : '#2a6cff'};color:${isEq ? '#111' : 'white'};border:none;border-radius:4px;cursor:${isEq ? 'default' : 'pointer'};">${isEq ? 'EQUIPPED' : 'EQUIP'}</button>
        </div>`;
    }).join('');
    // 🎁 GIFTS — admin sent this hui skins (INVENTORY me yahan se EQUIP hoti hain).
    const gifted = loadGiftedSkins();
    const giftsHtml = gifted.length ? gifted.map((g, i) => {
        let img = '';
        try {
            const sk = g.code ? decodeSkinCode(g.code) : defaultSkin();
            img = skinPreviewDataURL(sk);
        } catch (e) { img = ''; }
        const cur = (() => { try { return localStorage.getItem(skinCodeKey()) || ''; } catch (e) { return ''; } })();
        // Equipped: code wali skin ka code match kare; ORIGINAL (code null) tab jab koi skin save nahi.
        const isEq = (g.code === null) ? (cur === '') : (String(g.code) === String(cur));
        return `<div class="inventory-gift-box" data-idx="${i}" style="display:flex;flex-direction:column;align-items:center;gap:8px;background:rgba(255,215,0,0.08);padding:12px;border-radius:10px;border:1px solid ${isEq ? '#00ffcc' : '#ffd70055'};text-align:center;cursor:pointer;">
            ${img ? `<img src="${img}" alt="${escapeHtml(g.name)}" style="width:64px;height:112px;image-rendering:pixelated;background:#0a1a4a;border-radius:4px;">` : `<div style="width:64px;height:112px;display:flex;align-items:center;justify-content:center;font-size:24px;background:#0a1a4a;border-radius:4px;">🎁</div>`}
            <div style="font-size:13px;font-weight:900;">${escapeHtml(g.name)}</div>
            <div style="font-size:11px;color:#aaa;">🎁 ${escapeHtml(g.from || 'Admin')} sent this</div>
            <button class="inventory-gift-equip-btn" data-idx="${i}" ${isEq ? 'disabled' : ''} style="width:100%;margin-top:auto;padding:8px 12px;font-size:11px;font-weight:bold;background:${isEq ? '#00ffcc' : '#ffd700'};color:#111;border:none;border-radius:4px;cursor:${isEq ? 'default' : 'pointer'};">${isEq ? 'EQUIPPED' : 'EQUIP'}</button>
        </div>`;
    }).join('') : '<div style="font-size:12px;color:#888;padding:6px 0;">No gifts yet — when the admin sends you a skin it will appear here.</div>';
    // 🎨 GUN SKINS — QUEST painter se PUBLISH ki hui skins (per-account).
    const gunSkins = getGunSkins();
    const equippedGunSkins = getEquippedGunSkins();
    const gunSkinsHtml = gunSkins.length ? gunSkins.map((s) => {
        const gunName = GUN_SKIN_DEFS[s.gunId] ? GUN_SKIN_DEFS[s.gunId].name : s.gunId;
        const isEq = equippedGunSkins[s.gunId] === s.id;
        const preview = gunSkinPreviewDataURL(s);
        return `<div style="display:flex;flex-direction:column;align-items:center;gap:8px;background:rgba(0,255,204,0.06);padding:12px;border-radius:10px;border:1px solid ${isEq ? '#00ffcc' : '#333'};text-align:center;">
            <div style="font-size:24px;">🎨</div>
            <div style="font-size:13px;font-weight:900;">${escapeHtml(s.name)}</div>
            <div style="font-size:11px;color:#aaa;">${gunName} skin</div>
            ${preview ? `<img src="${preview}" alt="${escapeHtml(s.name)}" style="width:96px;height:64px;image-rendering:pixelated;background:#0a1a4a;border-radius:4px;border:1px solid #333;">` : `<div style="font-size:24px;">🎨</div>`}
            <div style="display:flex;gap:6px;width:100%;margin-top:auto;">
                <button class="inventory-gunskin-equip-btn" data-id="${s.id}" data-gun="${s.gunId}" ${isEq ? 'disabled' : ''} style="flex:1;padding:8px 12px;font-size:11px;font-weight:bold;background:${isEq ? '#00ffcc' : '#2a6cff'};color:${isEq ? '#111' : 'white'};border:none;border-radius:4px;cursor:${isEq ? 'default' : 'pointer'};">${isEq ? 'EQUIPPED' : 'EQUIP'}</button>
                <button class="inventory-gunskin-del-btn" data-id="${s.id}" style="padding:8px 10px;font-size:11px;font-weight:bold;background:#7f1d1d;color:white;border:none;border-radius:4px;cursor:pointer;">🗑️</button>
            </div>
        </div>`;
    }).join('') : '<div style="font-size:12px;color:#888;padding:6px 0;">No gun skins yet.</div>';
    // 📦 Har section (SKINS / GIFTS / GUNS) apni grid me — box type, ek row me kai boxes.
    const invGrid = 'display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px;margin-top:8px;';
    list.innerHTML = `<div style="font-size:13px;font-weight:900;color:#00ffcc;margin-top:4px;">SKINS</div><div style="${invGrid}">` + skinsHtml + `</div>` +
        `<div style="font-size:13px;font-weight:900;color:#ffd700;margin-top:14px;">🎁 GIFTS (sent by admin)</div><div style="${invGrid}">` + giftsHtml + `</div>` +
        `<div style="font-size:13px;font-weight:900;color:#ffd700;margin-top:14px;">GUNS</div><div style="${invGrid}">` + gunsHtml + `</div>` +
        `<div style="font-size:13px;font-weight:900;color:#00ffcc;margin-top:14px;">🎨 GUN SKINS (QUEST painter)</div><div style="${invGrid}">` + gunSkinsHtml + `</div>`;
    list.querySelectorAll('.inventory-gunskin-equip-btn').forEach((b) => {
        b.addEventListener('click', () => equipGunSkin(b.dataset.gun, b.dataset.id));
    });
    list.querySelectorAll('.inventory-gunskin-del-btn').forEach((b) => {
        b.addEventListener('click', () => { removeGunSkin(b.dataset.id); applyEquippedGunSkins(); renderInventoryPanel(); });
    });
    list.querySelectorAll('.inventory-equip-btn').forEach((b) => {
        b.addEventListener('click', () => equipInventorySkin(b.dataset.id));
    });
    // 🔍 Box par click = INSPECT popup (EQUIP button par click = equip, inspect nahi).
    list.querySelectorAll('.inventory-skin-box').forEach((box) => {
        box.addEventListener('click', (e) => {
            if (e.target.closest('button')) return;
            openSkinInspectById(box.dataset.id);
        });
    });
    list.querySelectorAll('.inventory-gift-box').forEach((box) => {
        box.addEventListener('click', (e) => {
            if (e.target.closest('button')) return;
            openSkinInspectGift(parseInt(box.dataset.idx, 10) || 0);
        });
    });
    list.querySelectorAll('.inventory-gift-equip-btn').forEach((b) => {
        b.addEventListener('click', () => equipGiftedSkin(parseInt(b.dataset.idx, 10) || 0));
    });
    list.querySelectorAll('.inventory-gun-equip-btn').forEach((b) => {
        b.addEventListener('click', () => equipInventoryGun(b.dataset.id));
    });
}
function closeInventory() {
    if (inspectOpen) closeSkinInspect(); // Inspect popup inventory ka hissa hai.
    const panel = document.getElementById('inventory-panel');
    if (!inventoryOpen && !panel) return;
    if (panel) panel.remove();
    const right = document.getElementById('lobby-right-panel');
    if (right) right.style.display = '';
    // 🏠 Panel wapas usi haal me lao (mod ko G se, dusri Gmail ko chhupa, guest ko khula).
    restoreLobbyCard();
    inventoryOpen = false;
    try { hidePanelBackdrop(); } catch (e) {} // 🎨 Backdrop band karo.
}

// 🔍 SKIN INSPECT — inventory me skin ke box par click karo to popup khule:
// us skin wala character 3D me dikhe, mouse se drag karke har side se dekho.
// Popup bhi baaki panels jaisa hai — admin drag/resize + COPY LAYOUT kar sakta hai
// (Jimmy layout bhejega, main default kar dunga).
let inspectOpen = false;
let inspectRenderer = null, inspectScene = null, inspectCamera = null, inspectChar = null;
let inspectRotY = 0, inspectRotX = 0; // mouse drag se ghumao
let inspectPanX = 0, inspectPanY = 0; // left+right dono dabakar drag = banda idhar-udhar (drag & drop)
let inspectDragging = false, inspectLastX = 0, inspectLastY = 0;
let inspectTouchPan = false, inspectTouchMidX = 0, inspectTouchMidY = 0; // mobile: 2 ungliyan = move
let inspectResizeObs = null;
function openSkinInspect(name, code) {
    const overlay = document.getElementById('name-overlay');
    if (!overlay) return;
    if (inspectOpen) closeSkinInspect();
    const panel = document.createElement('div');
    panel.id = 'skin-inspect-panel';
    // 📍 Position/size — saved layout (pointerx_lobby_pos_inspect) ya baked default.
    // Admin drag/resize kar sakta hai (mod-gated); COPY LAYOUT se code bhej do.
    const ip = getCenteredPanelPos('inspect', 640, 620); // 🎨 Beech me khule (saved ho to wahi).
    const ipW = Math.max(200, ip.width || 320);
    const ipH = Math.max(200, ip.height || 600);
    panel.style.cssText = 'position:absolute;left:' + ip.left + 'px;top:' + ip.top + 'px;width:' + ipW + 'px;height:' + ipH + 'px;background:rgba(8,16,60,0.98);padding:14px;overflow-y:auto;z-index:30;color:white;font-family:monospace;box-sizing:border-box;display:flex;flex-direction:column;';
    panel.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;">
            <div id="inspect-drag-handle" style="font-size:16px;font-weight:900;color:#00ffcc;cursor:move;user-select:none;">🔍 INSPECT — ${escapeHtml(name || 'Skin')}</div>
            <button id="inspect-close-btn" style="background:#222;color:#fff;border:1px solid #444;width:28px;height:28px;border-radius:4px;font-weight:bold;cursor:pointer;">✕</button>
        </div>
        <div style="display:flex;gap:8px;margin-top:10px;">
            <button id="inspect-copy-layout-btn" style="flex:1;padding:7px;font-size:12px;font-weight:900;background:#2a6cff;color:white;border:none;border-radius:6px;cursor:pointer;">📋 COPY LAYOUT</button>
            <button id="inspect-reset-view-btn" style="padding:7px 12px;font-size:12px;font-weight:900;background:#334155;color:white;border:none;border-radius:6px;cursor:pointer;">↺ RESET VIEW</button>
        </div>
        <div style="font-size:11px;color:#aaa;margin-top:6px;line-height:1.5;">Drag with the mouse to rotate — view from the front, back and sides. <b>Hold Left + Right and drag to move the character around (drag &amp; drop).</b> Press EQUIP in the inventory to equip.</div>
        <div id="skin-inspect-canvas-wrap" style="flex:1;min-height:0;margin-top:10px;position:relative;">
            <canvas id="skin-inspect-canvas" style="width:100%;height:100%;display:block;border-radius:8px;background:#0a1a4a;touch-action:none;cursor:grab;"></canvas>
        </div>
        <span id="inspect-resize-handle" style="position:absolute;right:2px;bottom:2px;font-size:13px;color:rgba(255,255,255,0.6);cursor:nwse-resize;user-select:none;">↘</span>
    `;
    overlay.appendChild(panel);
    try { themeLobbyPanel(panel); showPanelBackdrop(); } catch (e) {} // 🎨 Realistic theme + beech me + backdrop.
    // 🖱️📏 Drag + resize — sirf admin (mod) ke liye (andar isLobbyLayoutMod check hai).
    try { makeLobbyPanelDraggable(panel, 'inspect', document.getElementById('inspect-drag-handle')); } catch (e) {}
    try { makeLobbyPanelResizable(panel, 'inspect', document.getElementById('inspect-resize-handle')); } catch (e) {}
    inspectOpen = true;
    inspectRotY = 0; inspectRotX = 0; inspectPanX = 0; inspectPanY = 0;
    // 3D scene — apna chhota renderer (lobby scene se alag, apna character).
    try {
        const canvas = document.getElementById('skin-inspect-canvas');
        inspectRenderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
        inspectRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        inspectScene = new THREE.Scene();
        inspectCamera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
        inspectCamera.position.set(0, 1.15, 3.4);
        inspectCamera.lookAt(0, 1.0, 0);
        inspectScene.add(new THREE.AmbientLight(0xffffff, 0.9));
        const dl = new THREE.DirectionalLight(0xffffff, 0.9);
        dl.position.set(2, 4, 3);
        inspectScene.add(dl);
        // Neeche gol platform (character khada dikhe).
        const plat = new THREE.Mesh(new THREE.CircleGeometry(0.9, 32), new THREE.MeshStandardMaterial({ color: 0x1a2f5e, roughness: 1 }));
        plat.rotation.x = -Math.PI / 2;
        plat.position.y = 0;
        inspectScene.add(plat);
        inspectChar = createSteveCharacter('inspect', false); // T-pose (lobby pose nahi)
        const sk = code ? decodeSkinCode(code) : defaultSkin();
        if (sk) applySkinToCharacter(inspectChar, sk);
        inspectChar.group.rotation.y = 0;
        inspectScene.add(inspectChar.group);
    } catch (e) { inspectRenderer = null; }
    document.getElementById('inspect-close-btn').addEventListener('click', closeSkinInspect);
    document.getElementById('inspect-copy-layout-btn').addEventListener('click', () => copyPanelLayout('inspect'));
    document.getElementById('inspect-reset-view-btn').addEventListener('click', resetInspectView);
    const canvas = document.getElementById('skin-inspect-canvas');
    if (canvas) {
        canvas.addEventListener('mousedown', inspectCanvasDown);
        canvas.addEventListener('touchstart', inspectCanvasTouch, { passive: false });
        // Right-click menu band — warna right+left drag par menu khul jata.
        canvas.addEventListener('contextmenu', (e) => { try { e.preventDefault(); } catch (e2) {} });
    }
    window.addEventListener('mousemove', inspectCanvasMove);
    window.addEventListener('mouseup', inspectCanvasUp);
    window.addEventListener('touchmove', inspectCanvasTouchMove, { passive: false });
    window.addEventListener('touchend', inspectCanvasUp);
    // Resize — panel chhota/bara ho to canvas bhi.
    try {
        if (typeof ResizeObserver !== 'undefined') {
            inspectResizeObs = new ResizeObserver(() => { renderInspect(); });
            const wrap = document.getElementById('skin-inspect-canvas-wrap');
            if (wrap) inspectResizeObs.observe(wrap);
        }
    } catch (e) {}
    // Layout settle hone ke baad pehli render.
    try { requestAnimationFrame(() => { renderInspect(); }); } catch (e) { renderInspect(); }
}
function renderInspect() {
    if (!inspectRenderer || !inspectScene || !inspectCamera) return;
    try {
        const wrap = document.getElementById('skin-inspect-canvas-wrap');
        if (!wrap) return;
        const w = Math.max(50, wrap.clientWidth), h = Math.max(50, wrap.clientHeight);
        inspectRenderer.setSize(w, h, false);
        inspectCamera.aspect = w / h;
        inspectCamera.updateProjectionMatrix();
        inspectRenderer.render(inspectScene, inspectCamera);
    } catch (e) {}
}
function inspectCanvasDown(e) {
    inspectDragging = true;
    inspectLastX = e.clientX; inspectLastY = e.clientY;
    try { e.preventDefault(); } catch (e2) {}
}
function inspectCanvasMove(e) {
    if (!inspectDragging || !inspectChar) return;
    const dx = e.clientX - inspectLastX, dy = e.clientY - inspectLastY;
    inspectLastX = e.clientX; inspectLastY = e.clientY;
    // 🖱️ Left + Right DONO dabaye hon (buttons = 3) to banda MOVE karo (drag & drop),
    // warna sirf ek button = ghumao (rotate).
    if (e.buttons && (e.buttons & 3) === 3) {
        inspectPanX = Math.min(1.2, Math.max(-1.2, inspectPanX + dx * 0.005));
        inspectPanY = Math.min(1.2, Math.max(-0.8, inspectPanY - dy * 0.005));
        inspectChar.group.position.x = inspectPanX;
        inspectChar.group.position.y = inspectPanY;
    } else {
        inspectRotY += dx * 0.01;
        inspectRotX = Math.min(0.5, Math.max(-0.5, inspectRotX + dy * 0.005));
        inspectChar.group.rotation.y = inspectRotY;
        inspectChar.group.rotation.x = inspectRotX;
    }
    renderInspect();
}
function inspectCanvasUp() { inspectDragging = false; inspectTouchPan = false; }
function inspectCanvasTouch(e) {
    if (!e.touches || !e.touches[0]) return;
    // 📱 2 ungliyan = banda move karo; 1 ungli = ghumao.
    if (e.touches.length >= 2 && e.touches[1]) {
        inspectTouchPan = true;
        inspectDragging = false;
        inspectTouchMidX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
        inspectTouchMidY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
    } else {
        inspectTouchPan = false;
        inspectDragging = true;
        inspectLastX = e.touches[0].clientX; inspectLastY = e.touches[0].clientY;
    }
    try { e.preventDefault(); } catch (e2) {}
}
function inspectCanvasTouchMove(e) {
    if (!inspectChar || !e.touches) return;
    if (e.touches.length >= 2 && e.touches[1]) {
        const mx = (e.touches[0].clientX + e.touches[1].clientX) / 2;
        const my = (e.touches[0].clientY + e.touches[1].clientY) / 2;
        const dx = mx - inspectTouchMidX, dy = my - inspectTouchMidY;
        inspectTouchMidX = mx; inspectTouchMidY = my;
        inspectPanX = Math.min(1.2, Math.max(-1.2, inspectPanX + dx * 0.005));
        inspectPanY = Math.min(1.2, Math.max(-0.8, inspectPanY - dy * 0.005));
        inspectChar.group.position.x = inspectPanX;
        inspectChar.group.position.y = inspectPanY;
        renderInspect();
        try { e.preventDefault(); } catch (e2) {}
        return;
    }
    if (!inspectDragging || !e.touches[0]) return;
    const dx = e.touches[0].clientX - inspectLastX, dy = e.touches[0].clientY - inspectLastY;
    inspectLastX = e.touches[0].clientX; inspectLastY = e.touches[0].clientY;
    inspectRotY += dx * 0.01;
    inspectRotX = Math.min(0.5, Math.max(-0.5, inspectRotX + dy * 0.005));
    inspectChar.group.rotation.y = inspectRotY;
    inspectChar.group.rotation.x = inspectRotX;
    renderInspect();
    try { e.preventDefault(); } catch (e2) {}
}
// ↺ RESET VIEW — ghumaya/moved banda wapas beech me, seedha.
function resetInspectView() {
    inspectRotY = 0; inspectRotX = 0; inspectPanX = 0; inspectPanY = 0;
    if (inspectChar) {
        inspectChar.group.rotation.y = 0;
        inspectChar.group.rotation.x = 0;
        inspectChar.group.position.x = 0;
        inspectChar.group.position.y = 0;
    }
    renderInspect();
}
function closeSkinInspect() {
    const panel = document.getElementById('skin-inspect-panel');
    if (!inspectOpen && !panel) return;
    if (panel) panel.remove();
    window.removeEventListener('mousemove', inspectCanvasMove);
    window.removeEventListener('mouseup', inspectCanvasUp);
    window.removeEventListener('touchmove', inspectCanvasTouchMove);
    window.removeEventListener('touchend', inspectCanvasUp);
    try { if (inspectResizeObs) inspectResizeObs.disconnect(); } catch (e) {}
    inspectResizeObs = null;
    try { if (inspectRenderer) inspectRenderer.dispose(); } catch (e) {}
    inspectRenderer = null; inspectScene = null; inspectCamera = null; inspectChar = null;
    inspectDragging = false;
    inspectOpen = false;
    try { hidePanelBackdrop(); } catch (e) {} // 🎨 Backdrop band karo.
}
function openSkinInspectById(id) {
    try {
        const item = (typeof INVENTORY_SKINS !== 'undefined' ? INVENTORY_SKINS : []).find((s) => s.id === id);
        if (!item) return;
        openSkinInspect(item.name, item.code);
    } catch (e) {}
}
function openSkinInspectGift(idx) {
    try {
        const g = loadGiftedSkins()[idx];
        if (!g) return;
        openSkinInspect(g.name || 'Gift', g.code);
    } catch (e) {}
}

// 🛒 STORE — yahan se Name Change kharido (14 💎 = 1 name change).
// Google account par pehli name change FREE hoti hai, uske baad har dafa
// Store se kharidna hota hai. Diamonds level-up par milte hain (+5/level).
let storeOpen = false;
const STORE_ITEMS = [
    { id: 'namechange', name: 'Name Change', desc: 'Change your name once (Google account). First time FREE, then 14 💎 every time.', icon: '✏️', price: NAME_CHANGE_PRICE_DIAMONDS }
];
function openStore() {
    const overlay = document.getElementById('name-overlay');
    if (!overlay || document.getElementById('store-panel')) return;
    if (skinEditorOpen) closeSkinEditor();
    if (inventoryOpen) closeInventory();
    if (friendsOpen) closeFriends();
    if (typeof playSettingsOpen !== 'undefined' && playSettingsOpen) closePlaySettings();
    const panel = document.createElement('div');
    panel.id = 'store-panel';
    // 📍 Position/size — saved layout (pointerx_lobby_pos_store) ya baked default.
    // Admin drag/resize kar sakta hai (mod-gated); COPY LAYOUT se code bhej do.
    const sp = getCenteredPanelPos('store', 1021, 704); // 🎨 Beech me khule (saved ho to wahi).
    const spW = Math.max(200, sp.width || 320);
    const spH = Math.max(200, sp.height || 600);
    panel.style.cssText = 'position:absolute;left:' + sp.left + 'px;top:' + sp.top + 'px;width:' + spW + 'px;height:' + spH + 'px;background:rgba(8,16,60,0.98);padding:14px;overflow-y:auto;z-index:20;color:white;font-family:monospace;box-sizing:border-box;';
    panel.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;">
            <div id="store-drag-handle" style="font-size:16px;font-weight:900;color:#ffd700;cursor:move;user-select:none;">🛒 STORE</div>
            <button id="store-close-btn" style="background:#222;color:#fff;border:1px solid #444;width:28px;height:28px;border-radius:4px;font-weight:bold;cursor:pointer;">✕</button>
        </div>
        <button id="store-copy-layout-btn" style="width:100%;margin-top:10px;padding:7px;font-size:12px;font-weight:900;background:#2a6cff;color:white;border:none;border-radius:6px;cursor:pointer;">📋 COPY LAYOUT</button>
        <div id="store-balance" style="font-size:12px;color:#aaa;margin-top:6px;line-height:1.6;"></div>
        <div id="store-list" style="display:flex;flex-direction:column;gap:10px;margin-top:12px;"></div>
        <span id="store-resize-handle" style="position:absolute;right:2px;bottom:2px;font-size:13px;color:rgba(255,255,255,0.6);cursor:nwse-resize;user-select:none;">↘</span>
    `;
    overlay.appendChild(panel);
    try { themeLobbyPanel(panel); showPanelBackdrop(); } catch (e) {} // 🎨 Realistic theme + beech me + backdrop.
    // 🖱️📏 Drag + resize — sirf admin (mod) ke liye (andar isLobbyLayoutMod check hai).
    try { makeLobbyPanelDraggable(panel, 'store', document.getElementById('store-drag-handle')); } catch (e) {}
    try { makeLobbyPanelResizable(panel, 'store', document.getElementById('store-resize-handle')); } catch (e) {}
    const right = document.getElementById('lobby-right-panel');
    if (right) right.style.display = 'none';
    const card = document.getElementById('lobby-card');
    if (card) card.style.display = 'none';
    storeOpen = true;
    renderStorePanel();
    document.getElementById('store-close-btn').addEventListener('click', closeStore);
    document.getElementById('store-copy-layout-btn').addEventListener('click', () => copyPanelLayout('store'));
}
function renderStorePanel() {
    const list = document.getElementById('store-list');
    const bal = document.getElementById('store-balance');
    if (!list) return;
    const isG = isGoogleAccount();
    if (bal) {
        bal.innerHTML = isG
            ? `💎 Diamonds: <b style="color:#fff;">${totalDiamonds}</b> &nbsp;•&nbsp; ✏️ Name changes left: <b style="color:#fff;">${nameChangeCredits()}</b>${nameChangeFreeUsed() ? '' : ' <span style="color:#00ff88;">(first one FREE)</span>'}`
            : `💎 Diamonds: <b style="color:#fff;">${totalDiamonds}</b> &nbsp;•&nbsp; Guest: you can change your name for free`;
    }
    list.innerHTML = STORE_ITEMS.map((item) => {
        const afford = isG && totalDiamonds >= item.price;
        const btnLabel = !isG ? 'Google login required' : (afford ? `BUY (${item.price} 💎)` : `Need ${item.price} 💎`);
        return `<div style="display:flex;align-items:center;gap:10px;background:rgba(255,255,255,0.06);padding:10px;border-radius:8px;border:1px solid #333;">
            <div style="width:48px;height:48px;display:flex;align-items:center;justify-content:center;font-size:28px;background:#ffd70022;border-radius:4px;border:1px solid #ffd70055;">${item.icon}</div>
            <div style="flex:1;">
                <div style="font-size:14px;font-weight:900;">${item.name}</div>
                <div style="font-size:11px;color:#aaa;">${item.desc}</div>
                <div style="font-size:12px;color:#ffd700;font-weight:bold;margin-top:2px;">Price: ${item.price} 💎</div>
            </div>
            <button class="store-buy-btn" data-id="${item.id}" ${afford ? '' : 'disabled'} style="padding:8px 12px;font-size:11px;font-weight:bold;background:${afford ? '#ffd700' : '#333'};color:${afford ? '#111' : '#888'};border:none;border-radius:4px;cursor:${afford ? 'pointer' : 'default'};">${btnLabel}</button>
        </div>`;
    }).join('');
    list.querySelectorAll('.store-buy-btn').forEach((b) => {
        b.addEventListener('click', () => buyStoreItem(b.dataset.id));
    });
}
function buyStoreItem(id) {
    if (id === 'namechange') { buyNameChange(); return; }
}
function closeStore() {
    const panel = document.getElementById('store-panel');
    if (!storeOpen && !panel) return;
    if (panel) panel.remove();
    const right = document.getElementById('lobby-right-panel');
    if (right) right.style.display = '';
    restoreLobbyCard();
    storeOpen = false;
    try { hidePanelBackdrop(); } catch (e) {} // 🎨 Backdrop band karo.
}

// ⚙️ PLAY SETTINGS — Maps + Servers. PLAY SETTINGS button se khulta hai
// (sab players ke liye). Map: WorldX default; Select All / Unselect All.
// Pick rule: 0 select = trending (sab se zyada log), 1 = wahi map,
// saare = random, kuch = un me se random. Server: EU/Asia/NA/SA/Oceania/
// Middle East/Africa (region preference, per-account save).
let playSettingsOpen = false;
function openPlaySettings() {
    const overlay = document.getElementById('name-overlay');
    if (!overlay || document.getElementById('playsettings-panel')) return;
    if (skinEditorOpen) closeSkinEditor();
    if (inventoryOpen) closeInventory();
    if (storeOpen) closeStore();
    if (friendsOpen) closeFriends();
    if (typeof playSettingsOpen !== 'undefined' && playSettingsOpen) closePlaySettings();
    const panel = document.createElement('div');
    panel.id = 'playsettings-panel';
    // 📍 Position/size — saved layout (pointerx_lobby_pos_playsettings) ya baked default.
    // Admin drag/resize kar sakta hai (mod-gated); COPY LAYOUT se code bhej do.
    const pp = getCenteredPanelPos('playsettings', 560, 620); // 🎨 Beech me khule (saved ho to wahi).
    const ppW = Math.max(200, pp.width || 320);
    const ppH = Math.max(200, pp.height || 600);
    panel.style.cssText = 'position:absolute;left:' + pp.left + 'px;top:' + pp.top + 'px;width:' + ppW + 'px;height:' + ppH + 'px;background:rgba(8,16,60,0.98);padding:14px;overflow-y:auto;z-index:20;color:white;font-family:monospace;box-sizing:border-box;';
    panel.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;">
            <div id="playsettings-drag-handle" style="font-size:16px;font-weight:900;color:#00ffcc;cursor:move;user-select:none;">⚙️ PLAY SETTINGS</div>
            <button id="playsettings-close-btn" style="background:#222;color:#fff;border:1px solid #444;width:28px;height:28px;border-radius:4px;font-weight:bold;cursor:pointer;">✕</button>
        </div>
        <button id="playsettings-copy-layout-btn" style="width:100%;margin-top:10px;padding:7px;font-size:12px;font-weight:900;background:#2a6cff;color:white;border:none;border-radius:6px;cursor:pointer;">📋 COPY LAYOUT</button>
        <div id="playsettings-body" style="margin-top:12px;"></div>
        <span id="playsettings-resize-handle" style="position:absolute;right:2px;bottom:2px;font-size:13px;color:rgba(255,255,255,0.6);cursor:nwse-resize;user-select:none;">↘</span>
    `;
    overlay.appendChild(panel);
    try { themeLobbyPanel(panel); showPanelBackdrop(); } catch (e) {} // 🎨 Realistic theme + beech me + backdrop.
    // 🖱️📏 Drag + resize — sirf admin (mod) ke liye (andar isLobbyLayoutMod check hai).
    try { makeLobbyPanelDraggable(panel, 'playsettings', document.getElementById('playsettings-drag-handle')); } catch (e) {}
    try { makeLobbyPanelResizable(panel, 'playsettings', document.getElementById('playsettings-resize-handle')); } catch (e) {}
    const right = document.getElementById('lobby-right-panel');
    if (right) right.style.display = 'none';
    const card = document.getElementById('lobby-card');
    if (card) card.style.display = 'none';
    playSettingsOpen = true;
    renderPlaySettingsPanel();
    document.getElementById('playsettings-close-btn').addEventListener('click', closePlaySettings);
    document.getElementById('playsettings-copy-layout-btn').addEventListener('click', () => copyPanelLayout('playsettings'));
}
function renderPlaySettingsPanel() {
    const body = document.getElementById('playsettings-body');
    if (!body) return;
    const sel = getSelectedMaps();
    const region = getSelectedRegion();
    const picked = pickMap();
    // Maps = built-in + Jimmy ke maps. Teen sections: MAPS, SOLO
    // (WorldX + Xerese) aur PARKOUR (sirf knife, damage 0).
    const allMaps = getAllMaps();
    const mapRowHtml = (m) => {
        const isSel = sel.includes(m.id);
        const count = (mapPlayerCounts && typeof mapPlayerCounts[m.id] === 'number') ? mapPlayerCounts[m.id] : 0;
        const delBtn = m.custom ? `<button class="playsettings-map-del" data-id="${m.id}" title="Delete this custom map" style="margin-left:8px;padding:4px 8px;font-size:12px;background:#ff3333;color:white;border:none;border-radius:4px;cursor:pointer;">🗑️</button>` : '';
        return `<label style="display:flex;align-items:center;gap:10px;background:rgba(255,255,255,0.06);padding:10px 12px;border-radius:10px;border:1px solid ${isSel ? '#00ffcc' : '#333'};cursor:pointer;">
            <input type="checkbox" class="playsettings-map-check" data-id="${m.id}" ${isSel ? 'checked' : ''} style="width:18px;height:18px;cursor:pointer;">
            <span style="font-size:14px;font-weight:900;">🗺️ ${m.name}</span>
            <span style="font-size:11px;color:#aaa;">${m.desc}${m.custom ? ' (custom)' : ''}</span>
            <span style="margin-left:auto;font-size:11px;color:#00ffcc;">${count > 0 ? '👥 ' + count : ''}</span>
            ${delBtn}
        </label>`;
    };
    const mainMapsHtml = allMaps.filter((m) => m.section !== 'solo' && m.section !== 'parkour').map(mapRowHtml).join('');
    const soloMapsHtml = allMaps.filter((m) => m.section === 'solo').map(mapRowHtml).join('');
    const parkourMapsHtml = allMaps.filter((m) => m.section === 'parkour').map(mapRowHtml).join('');
    const regionsHtml = REGIONS.map((r) => {
        const isSel = region === r.id;
        return `<label style="display:flex;align-items:center;gap:10px;background:rgba(255,255,255,0.06);padding:10px 12px;border-radius:10px;border:1px solid ${isSel ? '#ffd700' : '#333'};cursor:pointer;">
            <input type="radio" name="playsettings-region" class="playsettings-region-radio" data-id="${r.id}" ${isSel ? 'checked' : ''} style="width:18px;height:18px;cursor:pointer;">
            <span style="font-size:14px;font-weight:900;">🌍 ${r.name}</span>
            <span style="font-size:11px;color:#aaa;">${r.desc}</span>
        </label>`;
    }).join('');
    body.innerHTML = `
        <div style="font-size:14px;font-weight:900;color:#00ffcc;">🗺️ MAPS</div>
        <div style="display:flex;gap:8px;margin-top:8px;">
            <button id="playsettings-select-all-btn" style="flex:1;padding:8px;font-size:12px;font-weight:900;background:#2a6cff;color:white;border:none;border-radius:6px;cursor:pointer;">✅ SELECT ALL</button>
            <button id="playsettings-unselect-all-btn" style="flex:1;padding:8px;font-size:12px;font-weight:900;background:#475569;color:white;border:none;border-radius:6px;cursor:pointer;">❌ UNSELECT ALL</button>
        </div>
        <div style="display:flex;flex-direction:column;gap:8px;margin-top:10px;">${mainMapsHtml}</div>
        <div style="font-size:14px;font-weight:900;color:#ff77ff;margin-top:16px;">🎯 SOLO</div>
        <div style="display:flex;flex-direction:column;gap:8px;margin-top:10px;">${soloMapsHtml}</div>
        <div style="font-size:14px;font-weight:900;color:#ff9933;margin-top:16px;">🏃 PARKOUR</div>
        <div style="font-size:11px;color:#aaa;margin-top:4px;">In parkour maps you only hold a knife, zero damage — nobody can kill anyone.</div>
        <div style="display:flex;flex-direction:column;gap:8px;margin-top:10px;">${parkourMapsHtml}</div>
        <div style="font-size:11px;color:#aaa;margin-top:8px;line-height:1.5;">Rule: if no map is selected, the <b>trending</b> map (most players) will play; <b>one</b> map selected means only that map plays; <b>all</b> selected means a random map plays.</div>
        <div style="margin-top:10px;padding:10px;background:rgba(0,255,204,0.08);border:1px solid #00ffcc55;border-radius:8px;font-size:13px;">▶ Is game ka map: <b style="color:#00ffcc;">${mapName(picked)}</b> ${sel.length === 0 ? '(trending)' : sel.length === 1 ? '' : '(random)'}</div>
        <div style="font-size:14px;font-weight:900;color:#ffd700;margin-top:16px;">🌍 SERVERS</div>
        <div style="display:flex;flex-direction:column;gap:8px;margin-top:10px;">${regionsHtml}</div>
        <div style="font-size:11px;color:#aaa;margin-top:8px;line-height:1.5;">Server: <b style="color:#ffd700;">${regionName(region)}</b> — region preference is saved (per-account). There is only one server for now; when regional servers are deployed you will connect by region.</div>
    `;
    // Map checkbox badlo → save + dobara render (pick update ho).
    body.querySelectorAll('.playsettings-map-check').forEach((cb) => {
        cb.addEventListener('change', () => {
            const ids = [];
            body.querySelectorAll('.playsettings-map-check:checked').forEach((c) => ids.push(c.dataset.id));
            setSelectedMaps(ids);
            renderPlaySettingsPanel();
        });
    });
    // Region radio badlo → save + dobara render.
    body.querySelectorAll('.playsettings-region-radio').forEach((rb) => {
        rb.addEventListener('change', () => {
            if (rb.checked) { setSelectedRegion(rb.dataset.id); renderPlaySettingsPanel(); }
        });
    });
    document.getElementById('playsettings-select-all-btn').addEventListener('click', () => {
        setSelectedMaps(getAllMaps().map((m) => m.id));
        renderPlaySettingsPanel();
    });
    document.getElementById('playsettings-unselect-all-btn').addEventListener('click', () => {
        setSelectedMaps([]);
        renderPlaySettingsPanel();
    });
    // Custom map delete (🗑️) — sirf custom maps par hota hai.
    body.querySelectorAll('.playsettings-map-del').forEach((btn) => {
        btn.addEventListener('click', (e) => {
            e.preventDefault(); e.stopPropagation();
            try { removeCustomMap(btn.dataset.id); } catch (err) {}
            renderPlaySettingsPanel();
        });
    });
}
function closePlaySettings() {
    const panel = document.getElementById('playsettings-panel');
    if (!playSettingsOpen && !panel) return;
    if (panel) panel.remove();
    const right = document.getElementById('lobby-right-panel');
    if (right) right.style.display = '';
    restoreLobbyCard();
    playSettingsOpen = false;
    try { hidePanelBackdrop(); } catch (e) {} // 🎨 Backdrop band karo.
}

// 👥 FRIENDS — doston ki list + friend requests. FRIENDS menu button se
// khulta hai (sab players ke liye, admin-only nahi). Do tabs: Friends
// aur F.Req (incoming requests). Search bar me kisi player ki 6-digit #ID
// daalo + Enter dabao → us player ko friend request jati hai; wo apne
// F.Req me tumhari profile dekh kar Accept ya Decline kar sakta hai.
function openFriends() {
    const overlay = document.getElementById('name-overlay');
    if (!overlay || document.getElementById('friends-panel')) return;
    if (skinEditorOpen) closeSkinEditor();
    if (inventoryOpen) closeInventory();
    if (storeOpen) closeStore();
    const panel = document.createElement('div');
    panel.id = 'friends-panel';
    // 📍 Position/size — saved layout (pointerx_lobby_pos_friends) ya baked default.
    // Admin drag/resize kar sakta hai (mod-gated); COPY LAYOUT se code bhej do.
    const fp = getCenteredPanelPos('friends', 1021, 704); // 🎨 Beech me khule (saved ho to wahi).
    const fpW = Math.max(200, fp.width || 320);
    const fpH = Math.max(200, fp.height || 600);
    panel.style.cssText = 'position:absolute;left:' + fp.left + 'px;top:' + fp.top + 'px;width:' + fpW + 'px;height:' + fpH + 'px;background:rgba(8,16,60,0.98);padding:14px;overflow-y:auto;z-index:20;color:white;font-family:monospace;box-sizing:border-box;';
    panel.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;">
            <div id="friends-drag-handle" style="font-size:16px;font-weight:900;color:#00d2ff;cursor:move;user-select:none;">👥 FRIENDS <span id="friends-count-badge" style="background:#00d2ff;color:#04263b;border-radius:10px;padding:1px 8px;font-size:12px;font-weight:900;vertical-align:middle;">0</span></div>
            <button id="friends-close-btn" style="background:#222;color:#fff;border:1px solid #444;width:28px;height:28px;border-radius:4px;font-weight:bold;cursor:pointer;">✕</button>
        </div>
        <button id="friends-copy-layout-btn" style="width:100%;margin-top:10px;padding:7px;font-size:12px;font-weight:900;background:#2a6cff;color:white;border:none;border-radius:6px;cursor:pointer;">📋 COPY LAYOUT</button>
        <div style="margin-top:10px;display:flex;gap:6px;">
            <input id="friends-search" type="text" maxlength="7" placeholder="Enter ID — the # is optional..." style="flex:1;box-sizing:border-box;padding:8px;font-size:13px;background:#111;color:white;border:1px solid #444;border-radius:6px;outline:none;min-width:0;">
            <button id="friends-send-btn" style="padding:8px 12px;font-size:12px;font-weight:900;background:#00d2ff;color:#062a33;border:none;border-radius:6px;cursor:pointer;flex-shrink:0;">SEND</button>
        </div>
        <div style="font-size:11px;color:#888;margin-top:4px;">Type the 6-digit ID and press Enter (with or without #) → that player gets a request.</div>
        <div style="display:flex;gap:6px;margin-top:12px;">
            <button id="friends-tab-friends" style="flex:1;padding:8px;font-size:13px;font-weight:900;border:none;border-radius:6px;cursor:pointer;">👥 Friends</button>
            <button id="friends-tab-requests" style="flex:1;padding:8px;font-size:13px;font-weight:900;border:none;border-radius:6px;cursor:pointer;">📩 F.Req <span id="friends-req-count" style="background:#ff4444;color:#fff;border-radius:10px;padding:1px 7px;font-size:11px;">0</span></button>
        </div>
        <div id="friends-list" style="display:flex;flex-direction:column;gap:8px;margin-top:12px;"></div>
        <div id="friends-req-list" style="display:none;flex-direction:column;gap:8px;margin-top:12px;"></div>
        <span id="friends-resize-handle" style="position:absolute;right:2px;bottom:2px;font-size:13px;color:rgba(255,255,255,0.6);cursor:nwse-resize;user-select:none;">↘</span>
    `;
    overlay.appendChild(panel);
    try { themeLobbyPanel(panel); showPanelBackdrop(); } catch (e) {} // 🎨 Realistic theme + beech me + backdrop.
    // 🖱️📏 Drag + resize — sirf admin (mod) ke liye (andar isLobbyLayoutMod check hai).
    try { makeLobbyPanelDraggable(panel, 'friends', document.getElementById('friends-drag-handle')); } catch (e) {}
    try { makeLobbyPanelResizable(panel, 'friends', document.getElementById('friends-resize-handle')); } catch (e) {}
    const right = document.getElementById('lobby-right-panel');
    if (right) right.style.display = 'none';
    const card = document.getElementById('lobby-card');
    if (card) card.style.display = 'none';
    friendsOpen = true;
    renderFriendsPanel();
    document.getElementById('friends-close-btn').addEventListener('click', closeFriends);
    document.getElementById('friends-copy-layout-btn').addEventListener('click', copyFriendsLayout);
    document.getElementById('friends-send-btn').addEventListener('click', sendFriendRequest);
    const search = document.getElementById('friends-search');
    if (search) search.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); sendFriendRequest(); } });
    document.getElementById('friends-tab-friends').addEventListener('click', () => { friendsTab = 'friends'; renderFriendsPanel(); });
    document.getElementById('friends-tab-requests').addEventListener('click', () => { friendsTab = 'requests'; renderFriendsPanel(); });
}
// 📋 PANEL COPY LAYOUT — kisi bhi side panel (Friends/Inventory/Store/Skins)
// ki current position/size copy karo; Jimmy mujhe bhej de to main use
// DEFAULT_LOBBY_LAYOUT me default kar dunga.
function copyPanelLayout(key) {
    try {
        const p = (typeof getLobbyPanelPos === 'function' && getLobbyPanelPos(key)) || { left: 295, top: 6, width: 1021, height: 704 };
        const obj = {};
        obj[key] = { left: Math.round(p.left), top: Math.round(p.top), height: Math.round(p.height || 600), width: Math.round(p.width || 320) };
        const json = JSON.stringify(obj);
        const label = key === 'friends' ? 'Friends' : key === 'inventory' ? 'Inventory' : key === 'store' ? 'Store' : key === 'skins' ? 'Skin Editor' : key;
        const done = () => { try { if (typeof lobbyToast === 'function') lobbyToast('✅ ' + label + ' layout copied! Send it to me and I will make it the default.'); } catch (e) {} };
        try {
            if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(json).then(done, () => { try { if (typeof lobbyToast === 'function') lobbyToast(label + ' layout: ' + json); } catch (e) {} });
            else if (typeof lobbyToast === 'function') lobbyToast(label + ' layout: ' + json);
        } catch (e) { try { if (typeof lobbyToast === 'function') lobbyToast(label + ' layout: ' + json); } catch (e2) {} }
    } catch (e) {}
}
// 📋 FRIENDS COPY LAYOUT — panel ki current position/size copy karo,
// Jimmy mujhe bhej de to main use DEFAULT_LOBBY_LAYOUT.friends me default kar dunga.
function copyFriendsLayout() { copyPanelLayout('friends'); }
function renderFriendsPanel() {
    const list = document.getElementById('friends-list');
    const reqList = document.getElementById('friends-req-list');
    const countEl = document.getElementById('friends-req-count');
    const tabF = document.getElementById('friends-tab-friends');
    const tabR = document.getElementById('friends-tab-requests');
    if (!list || !reqList) return;
    // F.Req count badge (tab + menu button dono).
    const n = (friendRequests || []).length;
    if (countEl) countEl.textContent = String(n);
    updateFriendsBadge();
    // Tabs — active wala cyan, doosra grey.
    if (tabF) { tabF.style.background = friendsTab === 'friends' ? '#00d2ff' : '#222'; tabF.style.color = friendsTab === 'friends' ? '#062a33' : '#ccc'; }
    if (tabR) { tabR.style.background = friendsTab === 'requests' ? '#00d2ff' : '#222'; tabR.style.color = friendsTab === 'requests' ? '#062a33' : '#ccc'; }
    list.style.display = friendsTab === 'friends' ? 'flex' : 'none';
    reqList.style.display = friendsTab === 'requests' ? 'flex' : 'none';
    // 👥 Friends list — PFP + naam + gold #ID + online dot.
    if (!friendsList.length) {
        list.innerHTML = '<div style="color:#888;font-size:12px;text-align:center;padding:14px 6px;">No friends yet.<br>Enter an #ID above to send a request!</div>';
    } else {
        const rows = (friendsList || []).slice().sort((a, b) => ((b.online ? 1 : 0) - (a.online ? 1 : 0)) || String(a.name || '').localeCompare(String(b.name || '')));
        list.innerHTML = rows.map((p) => {
            const nm = String(p.name || 'Player');
            const pid = String(p.playerId || '??????');
            const pfp = String(p.pfp || '');
            const dot = p.online ? '<span style="color:#00ff88;" title="Online">●</span> ' : '<span style="color:#666;" title="Offline">○</span> ';
            // ✅ Meri lobby me khada hai aur ready hai to ✅, warna ❌.
            const inMyLobby = (lobbyMembers || []).some((mm) => mm && mm.key === p.key);
            const readyMark = inMyLobby ? (p.ready ? ' ✅' : ' ❌') : '';
            const statusText = (!p.online ? 'Offline' : (p.inGame ? '🎮 In game' : '🟢 In lobby')) + readyMark;
            const statusColor = !p.online ? '#888' : (p.inGame ? '#00ff88' : '#00d2ff');
            // 👥 Uski lobby me pehle se ho to Join ki jagah Leave dikhao.
            const inTheirLobby = !!(typeof lobbyHostKey === 'string' && lobbyHostKey && lobbyHostKey === String(p.key || ''));
            const joinLabel = inTheirLobby ? '🚪 Leave' : '🎮 Join';
            const joinBg = inTheirLobby ? '#ff8800' : '#00c853';
            const img = pfp
                ? '<img src="' + escapeHtml(pfp) + '" style="width:36px;height:36px;border-radius:50%;object-fit:cover;flex-shrink:0;' + (p.online ? '' : 'filter:grayscale(1);opacity:0.7;') + '" alt="">'
                : '<div style="width:36px;height:36px;border-radius:50%;background:#334155;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:16px;flex-shrink:0;' + (p.online ? '' : 'opacity:0.6;') + '">' + escapeHtml(nm.charAt(0).toUpperCase()) + '</div>';
            return '<div style="display:flex;gap:8px;align-items:center;background:rgba(255,255,255,0.05);border-radius:8px;padding:7px 8px;">'
                + img
                + '<div style="min-width:0;flex:1;">'
                + '<div style="color:#fff;font-size:13px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + dot + escapeHtml(nm) + ' <span style="color:#ffd700;">#' + escapeHtml(pid) + '</span></div>'
                + '<div style="color:' + statusColor + ';font-size:11px;">' + statusText + '</div>'
                + '</div>'
                + '<button class="friend-join-btn" data-key="' + escapeHtml(String(p.key || '')) + '" data-name="' + escapeHtml(nm) + '" style="padding:6px 10px;font-size:11px;font-weight:900;background:' + joinBg + ';color:#fff;border:none;border-radius:6px;cursor:pointer;flex-shrink:0;' + (p.online ? '' : 'opacity:0.45;') + '">' + joinLabel + '</button>'
                + '<button class="friend-chat-btn" data-key="' + escapeHtml(String(p.key || '')) + '" data-name="' + escapeHtml(nm) + '" data-pid="' + escapeHtml(pid) + '" style="position:relative;padding:6px 10px;font-size:11px;font-weight:900;background:#00d2ff;color:#062a33;border:none;border-radius:6px;cursor:pointer;flex-shrink:0;">💬 Chat' + (friendChatUnread[p.key] ? '<span style="position:absolute;top:-6px;right:-6px;min-width:16px;height:16px;padding:0 4px;background:#ff3333;color:#fff;border-radius:8px;font-size:10px;line-height:16px;text-align:center;box-shadow:0 1px 3px rgba(0,0,0,0.5);">' + friendChatUnread[p.key] + '</span>' : '') + '</button>'
                + '<button class="friend-remove-btn" data-key="' + escapeHtml(String(p.key || '')) + '" data-name="' + escapeHtml(nm) + '" data-pid="' + escapeHtml(pid) + '" style="padding:6px 10px;font-size:11px;font-weight:900;background:#ff4444;color:#fff;border:none;border-radius:6px;cursor:pointer;flex-shrink:0;">❌ Remove</button>'
                + '</div>';
        }).join('');
        list.querySelectorAll('.friend-join-btn').forEach((b) => {
            b.addEventListener('click', () => joinFriend(b.dataset.key, b.dataset.name));
        });
        list.querySelectorAll('.friend-chat-btn').forEach((b) => {
            b.addEventListener('click', () => openFriendChat(b.dataset.key, b.dataset.name, b.dataset.pid));
        });
        list.querySelectorAll('.friend-remove-btn').forEach((b) => {
            b.addEventListener('click', () => openRemoveFriendConfirm({ key: b.dataset.key, name: b.dataset.name, playerId: b.dataset.pid }));
        });
    }
    // 📩 F.Req — aayi hui requests: sender ki profile + Accept / Decline.
    if (!friendRequests.length) {
        reqList.innerHTML = '<div style="color:#888;font-size:12px;text-align:center;padding:14px 6px;">No friend requests yet.</div>';
    } else {
        reqList.innerHTML = friendRequests.map((p) => {
            const nm = String(p.name || 'Player');
            const pid = String(p.playerId || '??????');
            const pfp = String(p.pfp || '');
            const key = String(p.key || '');
            const img = pfp
                ? '<img src="' + escapeHtml(pfp) + '" style="width:36px;height:36px;border-radius:50%;object-fit:cover;flex-shrink:0;" alt="">'
                : '<div style="width:36px;height:36px;border-radius:50%;background:#334155;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:16px;flex-shrink:0;">' + escapeHtml(nm.charAt(0).toUpperCase()) + '</div>';
            return '<div style="display:flex;gap:8px;align-items:center;background:rgba(255,255,255,0.05);border-radius:8px;padding:7px 8px;">'
                + img
                + '<div style="min-width:0;flex:1;">'
                + '<div style="color:#fff;font-size:13px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + escapeHtml(nm) + ' <span style="color:#ffd700;">#' + escapeHtml(pid) + '</span></div>'
                + '<div style="color:#aaa;font-size:11px;">Sending friend request</div>'
                + '</div>'
                + '<button class="friend-accept-btn" data-key="' + escapeHtml(key) + '" style="padding:6px 10px;font-size:12px;font-weight:900;background:#00cc66;color:#fff;border:none;border-radius:6px;cursor:pointer;">✅ Accept</button>'
                + '<button class="friend-decline-btn" data-key="' + escapeHtml(key) + '" style="padding:6px 10px;font-size:12px;font-weight:900;background:#ff4444;color:#fff;border:none;border-radius:6px;cursor:pointer;">❌ Decline</button>'
                + '</div>';
        }).join('');
        reqList.querySelectorAll('.friend-accept-btn').forEach((b) => {
            b.addEventListener('click', () => respondFriendRequest(b.dataset.key, true));
        });
        reqList.querySelectorAll('.friend-decline-btn').forEach((b) => {
            b.addEventListener('click', () => respondFriendRequest(b.dataset.key, false));
        });
    }
}
function updateFriendsBadge() {
    // FRIENDS menu button par pending requests ka count (0 ho to chhupa).
    try {
        const b = document.getElementById('friends-req-badge');
        if (b) {
            const n = (friendRequests || []).length;
            b.style.display = n > 0 ? '' : 'none';
            b.textContent = String(n);
        }
    } catch (e) {}
    // 👥 Header me total friends ki ginti (hamesha dikhe) — renderFriendsPanel se call hota hai.
    try {
        const c = document.getElementById('friends-count-badge');
        if (c) c.textContent = String((friendsList || []).length);
    } catch (e) {}
}
// 💬 FRIEND CHAT — window, history, send/receive.
// History per-account + friend key (localStorage, 100 messages tak).
function friendChatStorageKey(key) {
    const acc = (typeof skinAccountId !== 'undefined' && skinAccountId) ? skinAccountId : 'v1';
    return 'pointerx_friendchat_' + acc + '_' + String(key || '');
}
function loadFriendChatHistory(key) {
    try {
        const raw = localStorage.getItem(friendChatStorageKey(key));
        const arr = raw ? JSON.parse(raw) : [];
        friendChatMessages[key] = Array.isArray(arr) ? arr.slice(-100) : [];
    } catch (e) { friendChatMessages[key] = []; }
    if (!Array.isArray(friendChatMessages[key])) friendChatMessages[key] = [];
}
function saveFriendChatHistory(key) {
    try {
        const arr = (friendChatMessages[key] || []).slice(-100);
        localStorage.setItem(friendChatStorageKey(key), JSON.stringify(arr));
    } catch (e) {}
}
function friendChatTimeStr(t) {
    try {
        const d = new Date(Number(t) || Date.now());
        let h = d.getHours(); const m = String(d.getMinutes()).padStart(2, '0');
        const ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12;
        return h + ':' + m + ' ' + ap;
    } catch (e) { return ''; }
}
// Chat window kholo (friend row ka 💬 Chat button).
function openFriendChat(key, name, pid) {
    if (!key) return;
    friendChatKey = String(key);
    friendChatName = String(name || 'Player');
    friendChatPid = String(pid || '??????');
    loadFriendChatHistory(friendChatKey);
    // Unread saaf karo (ab parh rahe ho).
    if (friendChatUnread[friendChatKey]) { delete friendChatUnread[friendChatKey]; if (friendsOpen) renderFriendsPanel(); }
    let win = document.getElementById('friend-chat-window');
    if (!win) {
        win = document.createElement('div');
        win.id = 'friend-chat-window';
        win.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:340px;max-width:92vw;z-index:1000002;font-family:monospace;background:linear-gradient(180deg,#1a2333,#0d1526);border:2px solid #ffd700;border-radius:12px;box-shadow:0 12px 40px rgba(0,0,0,0.6);display:flex;flex-direction:column;overflow:hidden;';
        win.innerHTML = '<div id="friend-chat-header" style="display:flex;align-items:center;gap:8px;padding:10px 12px;background:linear-gradient(180deg,#ffd700,#f0a500);color:#3a2500;cursor:move;user-select:none;">'
            + '<span id="friend-chat-title" style="font-size:14px;font-weight:900;flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">💬 Chat</span>'
            + '<button id="friend-chat-close" style="padding:2px 9px;font-size:14px;font-weight:900;background:#ff4444;color:#fff;border:none;border-radius:6px;cursor:pointer;">✕</button>'
            + '</div>'
            + '<div id="friend-chat-messages" style="flex:1;min-height:220px;max-height:320px;overflow-y:auto;padding:10px;display:flex;flex-direction:column;gap:6px;"></div>'
            + '<div style="display:flex;gap:6px;padding:10px;border-top:1px solid rgba(255,255,255,0.12);">'
            + '<input id="friend-chat-input" type="text" maxlength="500" placeholder="Type a message..." autocomplete="off" style="flex:1;min-width:0;padding:9px 10px;font-size:13px;border:1px solid rgba(255,255,255,0.25);border-radius:8px;background:rgba(255,255,255,0.08);color:#fff;outline:none;">'
            + '<button id="friend-chat-send" style="padding:9px 14px;font-size:13px;font-weight:900;background:#00d2ff;color:#062a33;border:none;border-radius:8px;cursor:pointer;">Send</button>'
            + '</div>';
        document.body.appendChild(win);
        // ✕ band karo.
        win.querySelector('#friend-chat-close').addEventListener('click', closeFriendChat);
        // Send button + Enter.
        win.querySelector('#friend-chat-send').addEventListener('click', sendFriendChatMessage);
        win.querySelector('#friend-chat-input').addEventListener('keydown', (e) => {
            if (e.key === 'Enter') { e.preventDefault(); sendFriendChatMessage(); }
            e.stopPropagation();
        });
        win.querySelector('#friend-chat-input').addEventListener('click', (e) => e.stopPropagation());
        // Header se drag karo.
        const header = win.querySelector('#friend-chat-header');
        header.addEventListener('mousedown', (e) => {
            if (e.target && e.target.id === 'friend-chat-close') return;
            const r = win.getBoundingClientRect();
            const ox = e.clientX - r.left, oy = e.clientY - r.top;
            win.style.transform = 'none'; win.style.left = r.left + 'px'; win.style.top = r.top + 'px';
            const mv = (ev) => { win.style.left = Math.max(0, Math.min(window.innerWidth - 80, ev.clientX - ox)) + 'px'; win.style.top = Math.max(0, Math.min(window.innerHeight - 60, ev.clientY - oy)) + 'px'; };
            const up = () => { window.removeEventListener('mousemove', mv); window.removeEventListener('mouseup', up); };
            window.addEventListener('mousemove', mv);
            window.addEventListener('mouseup', up);
            e.preventDefault();
        });
    }
    win.style.display = 'flex';
    const title = document.getElementById('friend-chat-title');
    if (title) title.textContent = '💬 ' + friendChatName + ' (#' + friendChatPid + ')';
    renderFriendChatMessages();
    const inp = document.getElementById('friend-chat-input');
    if (inp) { try { inp.focus(); } catch (e) {} }
}
function closeFriendChat() {
    friendChatKey = null;
    const win = document.getElementById('friend-chat-window');
    if (win) win.style.display = 'none';
}
// Messages dikhao (neeche scroll, apne right/green, uske left/grey).
function renderFriendChatMessages() {
    const box = document.getElementById('friend-chat-messages');
    if (!box || !friendChatKey) return;
    const msgs = friendChatMessages[friendChatKey] || [];
    if (!msgs.length) {
        box.innerHTML = '<div style="color:#888;font-size:12px;text-align:center;padding:20px 6px;">No messages yet.<br>Send the first message! 💬</div>';
        return;
    }
    box.innerHTML = msgs.map((m) => {
        const mine = !!m.mine;
        const txt = escapeHtml(String(m.text || ''));
        const tm = friendChatTimeStr(m.time);
        return '<div style="max-width:82%;align-self:' + (mine ? 'flex-end' : 'flex-start') + ';background:' + (mine ? '#00c853' : 'rgba(255,255,255,0.10)') + ';color:#fff;border-radius:10px;padding:7px 10px;font-size:13px;line-height:1.4;word-break:break-word;">'
            + txt
            + '<div style="font-size:10px;opacity:0.7;text-align:right;margin-top:2px;">' + tm + '</div>'
            + '</div>';
    }).join('');
    try { box.scrollTop = box.scrollHeight; } catch (e) {}
}
// Message bhejo (server ko, dost online ho to us tak).
function sendFriendChatMessage() {
    const inp = document.getElementById('friend-chat-input');
    if (!inp || !friendChatKey) return;
    const text = String(inp.value || '').trim();
    if (!text) return;
    if (!socket) { try { if (typeof lobbyToast === 'function') lobbyToast('❌ Not connected to the server — come to the lobby first.'); } catch (e) {} return; }
    // Apna message turant dikhao (optimistic).
    if (!Array.isArray(friendChatMessages[friendChatKey])) friendChatMessages[friendChatKey] = [];
    friendChatMessages[friendChatKey].push({ fromKey: 'me', fromName: 'You', text, time: Date.now(), mine: true });
    saveFriendChatHistory(friendChatKey);
    renderFriendChatMessages();
    inp.value = '';
    try { inp.focus(); } catch (e) {}
    try { socket.emit('sendFriendMessage', { toKey: friendChatKey, text }); } catch (e) {}
    // ⏳ Server se jawab (friendMessageResult) na aaye to message deliver
    // nahi hua — purana server ya dost ki purani app.js. Chup chaap nahi,
    // saaf batao taake pata chale kya karna hai.
    try { if (friendChatPendingTimer) clearTimeout(friendChatPendingTimer); } catch (e) {}
    friendChatPendingTimer = setTimeout(() => {
        friendChatPendingTimer = null;
        try { if (typeof lobbyToast === 'function') lobbyToast('⚠️ Message not delivered! Restart the server (new servers.js) and give your friend the new app.js — otherwise the message will not reach them.'); } catch (e) {}
        try { showGameNotification('⚠️ Message not delivered — restart the server and give your friend the new app.js.'); } catch (e) {}
    }, 4000);
}
function sendFriendRequest() {
    const input = document.getElementById('friends-search');
    const raw = input ? String(input.value || '') : '';
    const pid = raw.replace(/[^0-9]/g, '').substring(0, 6);
    if (!/^[0-9]{6}$/.test(pid)) {
        try { if (typeof lobbyToast === 'function') lobbyToast('❌ ID must be 6 digits (like #123456).'); } catch (e) {}
        return;
    }
    try { socket.emit('sendFriendRequest', { playerId: pid }); } catch (e) {}
    if (input) input.value = '';
}
function respondFriendRequest(fromKey, accept) {
    if (!fromKey) return;
    try { socket.emit('respondFriendRequest', { fromKey: String(fromKey), accept: !!accept }); } catch (e) {}
}
// ❌ REMOVE FRIEND — pehle chhota sa confirm popup, phir server se remove.
function openRemoveFriendConfirm(p) {
    try {
        closeRemoveFriendConfirm();
        const overlay = document.getElementById('name-overlay');
        if (!overlay || !p || !p.key) return;
        pendingRemoveFriend = { key: String(p.key), name: String(p.name || 'Player'), playerId: String(p.playerId || '??????') };
        const pop = document.createElement('div');
        pop.id = 'friend-remove-confirm';
        pop.style.cssText = 'position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,0.6);z-index:30;';
        pop.innerHTML = `
            <div style="background:#0a1740;border:1px solid #444;border-radius:12px;padding:18px;width:300px;max-width:86vw;color:white;font-family:monospace;text-align:center;box-shadow:0 10px 40px rgba(0,0,0,0.6);">
                <div style="font-size:15px;font-weight:900;">❌ Remove Friend?</div>
                <div style="font-size:13px;color:#ccc;margin-top:10px;line-height:1.6;">Remove <b style="color:#fff;">${escapeHtml(pendingRemoveFriend.name)}</b> <span style="color:#ffd700;">#${escapeHtml(pendingRemoveFriend.playerId)}</span> from your friends?</div>
                <div style="display:flex;gap:8px;margin-top:16px;">
                    <button id="friend-remove-yes-btn" style="flex:1;padding:10px;font-size:13px;font-weight:900;background:#ff4444;color:#fff;border:none;border-radius:6px;cursor:pointer;">✅ Yes, Remove</button>
                    <button id="friend-remove-no-btn" style="flex:1;padding:10px;font-size:13px;font-weight:900;background:#334155;color:#fff;border:none;border-radius:6px;cursor:pointer;">Cancel</button>
                </div>
            </div>
        `;
        overlay.appendChild(pop);
        pop.addEventListener('click', (e) => { if (e.target === pop) closeRemoveFriendConfirm(); });
        document.getElementById('friend-remove-yes-btn').addEventListener('click', confirmRemoveFriend);
        document.getElementById('friend-remove-no-btn').addEventListener('click', closeRemoveFriendConfirm);
    } catch (e) {}
}
function closeRemoveFriendConfirm() {
    try {
        const pop = document.getElementById('friend-remove-confirm');
        if (pop) pop.remove();
        pendingRemoveFriend = null;
    } catch (e) {}
}
function confirmRemoveFriend() {
    try {
        if (!pendingRemoveFriend || !pendingRemoveFriend.key) { closeRemoveFriendConfirm(); return; }
        const k = pendingRemoveFriend.key;
        // ⚡ Turant list se hatao — server ka jawab aane ka wait na karo.
        // Poori profile save rakho, taake agar server mana kare to friend wapas la sakein.
        const full = (friendsList || []).find((f) => f && f.key === k);
        if (full) pendingRemoveFriend.profile = full;
        friendsList = (friendsList || []).filter((f) => f && f.key !== k);
        if (friendsOpen) renderFriendsPanel();
        try { socket.emit('removeFriend', { key: k }); } catch (e) {}
        // Popup band karo — pendingRemoveFriend tab tak rakho jab tak server ka jawab na aaye.
        const pop = document.getElementById('friend-remove-confirm');
        if (pop) pop.remove();
    } catch (e) {}
}
// 🎮 JOIN FRIEND — uski LOBBY me khade ho jao (game start NAHI hota).
// Uska character tumhari lobby me side pe khada ho jayega, tumhara
// apna character hamesha beech me rahega — aur uski screen par uska
// apna character beech me, tumhara side pe. Agar uski lobby me pehle
// se ho to yehi button Leave ban jata hai.
function joinFriend(key, name) {
    try {
        if (!key) return;
        // Pehle se uski lobby me ho to nikal jao (Leave).
        if (lobbyHostKey && lobbyHostKey === key) { leaveLobby(); return; }
        const f = (friendsList || []).find((x) => x && x.key === key);
        const nm = String((f && f.name) || name || 'Friend');
        if (!f || !f.online) { try { if (typeof lobbyToast === 'function') lobbyToast('⚫ ' + nm + ' is offline — cannot join.'); } catch (e) {} return; }
        if (f.inGame) { try { if (typeof lobbyToast === 'function') lobbyToast('🎮 ' + nm + ' is in a game right now — not in the lobby.'); } catch (e) {} return; }
        try { socket.emit('joinLobby', { key }); } catch (e) {}
    } catch (e) {}
}
// 🚪 LEAVE LOBBY — dost ki lobby se nikal kar apni khud ki lobby me wapas.
function leaveLobby() {
    try { socket.emit('leaveLobby', {}); } catch (e) {}
    // Turant side characters hatao — server ka jawab aane ka wait nahi.
    lobbyMembers = [];
    lobbyHostKey = null;
    lobbyYouAreHost = false;
    myReady = false;
    try { clearLobbySideChars(); } catch (e) {}
    try { updateReadyButton(); updatePlayButtonsDisabled(); updateLobbyCharName(); } catch (e) {}
    try { if (friendsOpen) renderFriendsPanel(); } catch (e) {}
}
// ✅ READY TOGGLE — dabao to ready, dobara dabao to STOP (un-ready).
function lobbyGroupHasOthers() { return Array.isArray(lobbyMembers) && lobbyMembers.length > 0; }
function lobbyGroupAllReady() {
    if (!myReady) return false;
    return (lobbyMembers || []).every((m) => m && m.ready === true);
}
function updateReadyButton() {
    try {
        const btn = document.getElementById('lobby-ready-btn');
        if (!btn) return;
        // 👥 READY sirf tab dikhao jab lobby me koi aur bhi ho (solo me chhupao).
        btn.style.display = lobbyGroupHasOthers() ? '' : 'none';
        // Ready ho to button STOP ban jaye (dabao to un-ready), warna ✅ READY.
        setPlayButtonLabel(btn, myReady ? '🛑 STOP' : '✅ READY');
        btn.style.background = myReady ? 'linear-gradient(180deg,#ff6b6b,#ff4444)' : 'linear-gradient(180deg,#4a86ff,#2a6cff)';
        btn.style.boxShadow = myReady ? '0 4px 0 #b91c1c,0 6px 10px rgba(0,0,0,0.3)' : '0 4px 0 #1a4dbb,0 6px 10px rgba(0,0,0,0.3)';
    } catch (e) {}
}
function toggleReady() {
    try {
        myReady = !myReady;
        try { socket.emit('setReady', { ready: myReady }); } catch (e) {}
        updateReadyButton();
        updatePlayButtonsDisabled();
        updateLobbyCharName(); // naam ke saath ✅ / ❌ badlo.
        try { if (typeof lobbyToast === 'function') lobbyToast(myReady ? '✅ You are ready! When everyone is ready, press PLAY.' : '🛑 You are no longer ready.'); } catch (e) {}
    } catch (e) {}
}
// 🎮 PLAY dabao — lobby me aur log hain to sab ready hone chahiye, warna PLAY nahi chalega.
function tryStartGame(name) {
    try {
        if (amBanned || amDisabled) return;
        if (lobbyGroupHasOthers()) {
            if (!lobbyGroupAllReady()) {
                const notReady = (lobbyMembers || []).filter((m) => m && m.ready !== true).map((m) => String(m.name || 'Player'));
                if (!myReady) notReady.unshift('You');
                try { if (typeof lobbyToast === 'function') lobbyToast('⏳ Not everyone is ready — ' + notReady.join(', ') + ' is not ready. Press READY!'); } catch (e) {}
                return;
            }
            // Sab ready — party start: server baaki members ko bhi game start bhejega.
            partyPlayPending = true;
            try { socket.emit('partyPlay', {}); } catch (e) { partyPlayPending = false; }
            setTimeout(() => { if (partyPlayPending) { partyPlayPending = false; startMatchmaking(name); } }, 5000);
            return;
        }
        startMatchmaking(name);
    } catch (e) {}
}
function closeFriends() {
    closeRemoveFriendConfirm();
    const panel = document.getElementById('friends-panel');
    if (!friendsOpen && !panel) return;
    if (panel) panel.remove();
    const right = document.getElementById('lobby-right-panel');
    if (right) right.style.display = '';
    restoreLobbyCard();
    friendsOpen = false;
    try { hidePanelBackdrop(); } catch (e) {} // 🎨 Backdrop band karo.
}
// 👥 SHARED LOBBY — doston ke characters apne character ke side pe khade.
// Apna character hamesha beech me (0,0,0); dost side pe (x = ±1.5, ±3.0...),
// halka sa beech ki taraf mude hue, naam upar. Skin + gun unki apni.
function clearLobbySideChars() {
    try {
        Object.keys(lobbySideChars).forEach((k) => {
            const c = lobbySideChars[k];
            if (c && c.group && lobbyScene) lobbyScene.remove(c.group);
        });
        lobbySideChars = {};
    } catch (e) {}
}
function renderLobbySideChars() {
    try {
        if (!lobbyScene || !lobbyCharacter) return;
        clearLobbySideChars();
        const others = (lobbyMembers || []).filter((m) => m && m.key);
        others.forEach((m, i) => {
            const steve = createSteveCharacter('lobby-side-' + m.key, true);
            // 🎨 Uski apni skin — meri nahi (game wale other-player jaisi logic).
            // Code kharab ho to bhi meri skin mat rehne do — baked default lagao.
            if (typeof m.skin === 'string' && m.skin) {
                const s = decodeSkinCode(m.skin);
                if (s) applySkinToCharacter(steve, s);
                else { const baked = (typeof DEFAULT_SKIN_CODE === 'string' && DEFAULT_SKIN_CODE) ? decodeSkinCode(DEFAULT_SKIN_CODE) : null; if (baked) applySkinToCharacter(steve, baked); }
            } else if (m.skin === '') {
                restoreSkinToCharacter(steve);
            } else {
                const baked = (typeof DEFAULT_SKIN_CODE === 'string' && DEFAULT_SKIN_CODE) ? decodeSkinCode(DEFAULT_SKIN_CODE) : null;
                if (baked) applySkinToCharacter(steve, baked);
            }
            const group = steve.group;
            // 👥 Position admin ki saved slot se (drag se badli hui) ya default se.
            const pos = getSideCharSlot(i);
            group.position.set(pos.x, 0, pos.z);
            // Halka sa beech ki taraf mudo — jaise main player ko dekh raha ho.
            group.rotation.order = 'YXZ';
            group.rotation.set(0, (pos.x > 0 ? -sideCharTurn : sideCharTurn), 0);
            setPlayerScale(group, sideCharSize);
            group.userData.sideSlot = i; // drag ke liye — kis slot ko pakda hai.
            // 🔫 Lobby gun (uski equipped slot-1 gun, AR-9 ya VITA).
            try {
                const gg = new THREE.Group();
                gg.position.set(lobbyGunX, lobbyGunY, lobbyGunZ);
                gg.rotation.set(0, Math.PI / 2, 0);
                gg.scale.set(lobbyGunScale, lobbyGunScale, lobbyGunScale);
                const _lg = m.gun1 === 'vita' ? buildVitaSniper() : buildAR9Gun();
                gg.add(_lg);
                // 🎨 Member ki gun skin lagao (server se aayi).
                try {
                    const _gs = (m.gunSkins && m.gunSkins[m.gun1 === 'vita' ? 'vita' : 'ar9']);
                    if (_gs && Array.isArray(_gs.pixels)) applyGunSkinToGroup(_lg, _gs);
                } catch (e) {}
                group.add(gg);
            } catch (e) {}
            const tag = createNameTag((m.ready ? '✅ ' : '❌ ') + String(m.name || 'Player'));
            tag.position.set(0, 2.05, 0);
            group.add(tag);
            lobbyScene.add(group);
            lobbySideChars[m.key] = { group, nameTag: tag };
        });
    } catch (e) {}
}
// 👥 SIDE CHARACTER SETTINGS — admin inhe badal kar COPY SIDE LAYOUT se
// bhejega, main inhe default kar dunga (jaise lobby panels ka layout).
function getSideCharSlot(i) {
    try {
        const raw = localStorage.getItem('pointerx_lobby_side_' + i);
        if (raw) {
            const p = JSON.parse(raw);
            if (p && typeof p.x === 'number' && typeof p.z === 'number') return { x: Math.min(5, Math.max(-5, p.x)), z: Math.min(2.5, Math.max(-1.5, p.z)) };
        }
    } catch (e) {}
    return { x: LOBBY_SIDE_X[i % LOBBY_SIDE_X.length], z: LOBBY_SIDE_Z[i % LOBBY_SIDE_Z.length] || 0 };
}
function saveSideCharSlot(i, x, z) {
    try { localStorage.setItem('pointerx_lobby_side_' + i, JSON.stringify({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100 })); } catch (e) {}
}
function setSideCharSize(v) {
    let n = parseFloat(v);
    if (isNaN(n)) return;
    n = Math.min(1, Math.max(0.3, n));
    sideCharSize = n;
    try { localStorage.setItem('pointerx_lobby_side_size', String(n)); } catch (e) {}
    const val = document.getElementById('lobby-side-size-value');
    if (val) val.textContent = n.toFixed(2);
    renderLobbySideChars();
}
function setSideCharTurn(v) {
    let n = parseFloat(v);
    if (isNaN(n)) return;
    n = Math.min(1.5, Math.max(-1.5, n));
    sideCharTurn = n;
    try { localStorage.setItem('pointerx_lobby_side_turn', String(n)); } catch (e) {}
    const val = document.getElementById('lobby-side-turn-value');
    if (val) val.textContent = n.toFixed(2);
    renderLobbySideChars();
}
function resetSideChar() {
    try {
        localStorage.removeItem('pointerx_lobby_side_size');
        localStorage.removeItem('pointerx_lobby_side_turn');
        for (let i = 0; i < 6; i++) localStorage.removeItem('pointerx_lobby_side_' + i);
    } catch (e) {}
    sideCharSize = DEFAULT_SIDE_CHAR_SIZE;
    sideCharTurn = DEFAULT_SIDE_CHAR_TURN;
    const ss = document.getElementById('lobby-side-size-slider');
    if (ss) ss.value = String(sideCharSize);
    const sv = document.getElementById('lobby-side-size-value');
    if (sv) sv.textContent = sideCharSize.toFixed(2);
    const ts = document.getElementById('lobby-side-turn-slider');
    if (ts) ts.value = String(sideCharTurn);
    const tv = document.getElementById('lobby-side-turn-value');
    if (tv) tv.textContent = sideCharTurn.toFixed(2);
    renderLobbySideChars();
    try { if (typeof lobbyToast === 'function') lobbyToast('✅ Side character reset (default size/turn/position).'); } catch (e) {}
}
function copySideCharLayout() {
    try {
        const slots = [];
        for (let i = 0; i < 6; i++) { const p = getSideCharSlot(i); slots.push({ x: Math.round(p.x * 100) / 100, z: Math.round(p.z * 100) / 100 }); }
        const json = JSON.stringify({ sideChars: { size: sideCharSize, turn: sideCharTurn, slots } });
        const done = () => { try { if (typeof lobbyToast === 'function') lobbyToast('✅ Side character layout copied! Send it to me and I will make it the default.'); } catch (e) {} };
        try {
            if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(json).then(done, () => { try { if (typeof lobbyToast === 'function') lobbyToast('Side layout: ' + json); } catch (e) {} });
            else if (typeof lobbyToast === 'function') lobbyToast('Side layout: ' + json);
        } catch (e) { try { if (typeof lobbyToast === 'function') lobbyToast('Side layout: ' + json); } catch (e2) {} }
    } catch (e) {}
}
// 🖱️ SIDE CHARACTER DRAG (admin only) — side character ko pakdo aur zameen
// par khinch lo (left/right + aage/peeche). Position slot ke hisab se save hoti hai.
let sideCharRaycaster = null;
function sideCharMeshes() {
    const out = [];
    try {
        Object.keys(lobbySideChars).forEach((k) => {
            const g = lobbySideChars[k] && lobbySideChars[k].group;
            if (g) g.traverse((c) => { if (c && c.isMesh) out.push(c); });
        });
    } catch (e) {}
    return out;
}
function sideCharGroundPoint(e) {
    try {
        if (!lobbyCamera) return null;
        if (!sideCharRaycaster) sideCharRaycaster = new THREE.Raycaster();
        const nx = (e.clientX / window.innerWidth) * 2 - 1;
        const ny = -(e.clientY / window.innerHeight) * 2 + 1;
        sideCharRaycaster.setFromCamera({ x: nx, y: ny }, lobbyCamera);
        const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
        const pt = new THREE.Vector3();
        const hit = sideCharRaycaster.ray.intersectPlane(plane, pt);
        if (!hit) return null;
        return { x: pt.x, z: pt.z };
    } catch (e) { return null; }
}
function sideCharSlotFromHit(hit) {
    try {
        let o = hit && hit.object;
        while (o) {
            if (o.userData && typeof o.userData.sideSlot === 'number') return o.userData.sideSlot;
            o = o.parent;
        }
    } catch (e) {}
    return -1;
}
function sideCharOverlayMouseDown(e) {
    try {
        if (!isLobbyLayoutMod()) return; // sirf admin drag kar sakta hai
        if (gameStarted) return; // game me nahi, sirf lobby me
        if (skinEditorOpen || inventoryOpen || storeOpen || friendsOpen) return;
        if (!lobbyScene || !lobbyCamera || !lobbyCharacter) return;
        if (e.button !== 0) return;
        const overlay = document.getElementById('name-overlay');
        if (!overlay || e.target !== overlay) return;
        const meshes = sideCharMeshes();
        if (!meshes.length) return;
        if (!sideCharRaycaster) sideCharRaycaster = new THREE.Raycaster();
        const nx = (e.clientX / window.innerWidth) * 2 - 1;
        const ny = -(e.clientY / window.innerHeight) * 2 + 1;
        sideCharRaycaster.setFromCamera({ x: nx, y: ny }, lobbyCamera);
        const hits = sideCharRaycaster.intersectObjects(meshes, false);
        if (!hits.length) return;
        const slot = sideCharSlotFromHit(hits[0]);
        if (slot < 0) return;
        const gp = sideCharGroundPoint(e);
        if (!gp) return;
        const entry = Object.keys(lobbySideChars).map((k) => lobbySideChars[k]).find((c) => c && c.group && c.group.userData.sideSlot === slot);
        const g = entry && entry.group;
        if (!g) return;
        sideCharDragging = { slot, startX: g.position.x, startZ: g.position.z, startPlaneX: gp.x, startPlaneZ: gp.z, startClientX: e.clientX, startClientY: e.clientY, moved: false };
        try { e.preventDefault(); } catch (e2) {}
    } catch (e) {}
}
function sideCharOverlayMouseMove(e) {
    try {
        if (!sideCharDragging) return;
        if (e.buttons === 0) { sideCharDragging = null; return; }
        const gp = sideCharGroundPoint(e);
        if (!gp) return;
        const d = sideCharDragging;
        if (Math.abs(e.clientX - d.startClientX) > 6 || Math.abs(e.clientY - d.startClientY) > 6) d.moved = true;
        const nx = Math.min(5, Math.max(-5, d.startX + (gp.x - d.startPlaneX)));
        const nz = Math.min(2.5, Math.max(-1.5, d.startZ + (gp.z - d.startPlaneZ)));
        const entry = Object.keys(lobbySideChars).map((k) => lobbySideChars[k]).find((c) => c && c.group && c.group.userData.sideSlot === d.slot);
        const g = entry && entry.group;
        if (g) g.position.set(nx, 0, nz);
    } catch (e) {}
}
function sideCharOverlayMouseUp(e) {
    try {
        if (!sideCharDragging) return;
        const d = sideCharDragging;
        sideCharDragging = null;
        if (!d.moved) return; // click tha, drag nahi
        const entry = Object.keys(lobbySideChars).map((k) => lobbySideChars[k]).find((c) => c && c.group && c.group.userData.sideSlot === d.slot);
        const g = entry && entry.group;
        if (!g) return;
        saveSideCharSlot(d.slot, g.position.x, g.position.z);
        try { if (typeof lobbyToast === 'function') lobbyToast('✅ Side character position saved — send it to me with COPY SIDE LAYOUT.'); } catch (e2) {}
    } catch (e) {}
}

function hideLobbyExtras() {
    ['crosshair','hud','score-dots','match-timer','chat-container','weapon-bar'].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.style.display = 'none';
    });
}
function showGameExtras() {
    // index.html me HUD default hidden hai (lobby me timer na dikhe),
    // is liye game start par sahi display value set karni parti hai
    // ('' se CSS wala display:none wapas aa jata).
    // match-timer 'flex' hai (TIME upar, time neeche) — 'block' se label
    // aur value ek hi line me aa jate.
    const gameDisplay = { 'crosshair': 'block', 'hud': 'block', 'score-dots': 'flex', 'match-timer': 'flex' };
    Object.keys(gameDisplay).forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.style.display = gameDisplay[id];
    });
    // weapon-bar: sirf game me dikhe, lobby me nahi.
    const wb = document.getElementById('weapon-bar');
    if (wb) wb.style.display = 'flex';
    // 😂 emote-bar bhi sirf game me dikhe.
    const eb = document.getElementById('emote-bar');
    if (eb) eb.style.display = 'flex';
    // chat-container yahan nahi — chat sirf Enter/T se khulta hai, game
    // start par nahi (warna messages screen par rehte hain).
}

function showGoogleNamePrompt(user) {
    // 🔒 Mod gate ke liye Google email + uid yaad rakho (sirf
    // technowarrior924@gmail.com ko customize options milte hain).
    try { currentGoogleEmail = String(user && user.email ? user.email : '').trim().toLowerCase(); } catch (e) { currentGoogleEmail = ''; }
    try { currentGoogleUid = String(user && user.uid ? user.uid : ''); } catch (e) { currentGoogleUid = ''; }
    // 🌍 W.W.P ke liye Google profile picture bhi yaad rakho.
    try { currentGooglePhotoURL = String(user && user.photoURL ? user.photoURL : ''); } catch (e) { currentGooglePhotoURL = ''; }
    const oldOverlay = document.getElementById('name-overlay');
    if (oldOverlay) oldOverlay.remove();
    const overlay = document.createElement('div');
    overlay.id = 'name-overlay';
    overlay.style.position = 'fixed';
    overlay.style.top = '0';
    overlay.style.left = '0';
    overlay.style.width = '100vw';
    overlay.style.height = '100vh';
    overlay.style.display = 'flex';
    overlay.style.zIndex = '999999';
    overlay.style.fontFamily = 'monospace';
    overlay.style.color = 'white';
    const defaultName = localStorage.getItem(`pointerx_user_${user.uid}`) || user.displayName || "GoogleUser";
    overlay.innerHTML = buildLobbyHTML({ mode: 'google', defaultName, email: user.email });
    document.body.appendChild(overlay);
    hideLobbyExtras();
    // Is Google account ki skin load karo (har account ki apni skin).
    try { setSkinAccount('g_' + user.uid); } catch (e) {}
    // 🎨 Skin server ko bhi bhejo — warna doosre players ko tumhari skin
    // nahi dikhegi (lobby side char + game). Connect par purani (default)
    // skin gayi thi, login ke baad sahi wali bhejni hai.
    try { sendMySkinToServer(); } catch (e) {}
    try { createLobbyCharacter(); } catch (e) {}
    setupLobbyMenus();
    const startBtn = document.getElementById('start-google-game');
    if (startBtn) startBtn.addEventListener('click', () => {
        const input = document.getElementById('google-custom-name');
        let finalName = input ? input.value.trim() : "GoogleUser";
        if (finalName === "") finalName = "GoogleUser";
        localStorage.setItem(`pointerx_user_${user.uid}`, finalName);
        tryStartGame(finalName); // 🔍 Pehle SEARCHING, phir MATCH FOUND, phir game (party ho to sab ready chahiye).
    });
    const logoutBtn = document.getElementById('prompt-logout-btn');
    if (logoutBtn) logoutBtn.addEventListener('click', () => {
        if (window.firebaseAuth && window.signOut) {
            window.signOut(window.firebaseAuth).then(() => { location.reload(); });
        }
    });
}

function initNamePrompt() {
    // Guest mode — koi Google email nahi, is liye mod gate band.
    currentGoogleEmail = '';
    currentGoogleUid = '';
    currentGooglePhotoURL = '';
    const oldOverlay = document.getElementById('name-overlay');
    if (oldOverlay) oldOverlay.remove();
    const overlay = document.createElement('div');
    overlay.id = 'name-overlay';
    overlay.style.position = 'fixed';
    overlay.style.top = '0';
    overlay.style.left = '0';
    overlay.style.width = '100vw';
    overlay.style.height = '100vh';
    overlay.style.display = 'flex';
    overlay.style.zIndex = '999999';
    overlay.style.fontFamily = 'monospace';
    overlay.style.color = 'white';
    const defaultGuestName = localStorage.getItem('pointerx_guest_name') || `Player_${Math.floor(Math.random()*1000)}`;
    overlay.innerHTML = buildLobbyHTML({ mode: 'guest', defaultName: defaultGuestName });
    document.body.appendChild(overlay);
    hideLobbyExtras();
    // Is guest naam ki skin load karo (har naam ki apni skin).
    try { setSkinAccount('guest_' + String(defaultGuestName).trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_')); } catch (e) {}
    // 🎨 Skin server ko bhi bhejo (Google wali wajah — login ke baad sahi skin).
    try { sendMySkinToServer(); } catch (e) {}
    try { createLobbyCharacter(); } catch (e) {}
    setupLobbyMenus();
    const googleBtn = document.getElementById('google-login-btn');
    if (googleBtn) {
        googleBtn.addEventListener('click', () => {
            const auth = window.firebaseAuth;
            const provider = window.googleProvider;
            if (auth && provider) {
                if (window.signInWithPopup) {
                    window.signInWithPopup(auth, provider)
                        .then((result) => { showGoogleNamePrompt(result.user); })
                        .catch((error) => {
                            if (error.code === 'auth/popup-blocked' && window.signInWithRedirect) {
                                window.signInWithRedirect(auth, provider);
                            } else {
                                alert("Google Login Failed: " + (error.message || "Try again."));
                            }
                        });
                } else if (window.signInWithRedirect) {
                    window.signInWithRedirect(auth, provider);
                }
            } else {
                alert("Firebase Auth is still initializing. Please wait a second!");
            }
        });
    }
    const joinBtn = document.getElementById('join-btn');
    if (joinBtn) {
        joinBtn.addEventListener('click', () => {
            const input = document.getElementById('player-name-input');
            let pName = input ? input.value.trim() : "Player";
            if (pName === "") pName = "Player";
            localStorage.setItem('pointerx_guest_name', pName);
            tryStartGame(pName); // 🔍 Pehle SEARCHING, phir MATCH FOUND, phir game (party ho to sab ready chahiye).
        });
    }
}

// 🌑 Apne player ka shadow — first-person me apna body dikhta nahi, is liye
// ek shadow-only body banate hain: Steve character jo sirf shadow daalta hai.
// Body layer 0 par hai (shadow camera use zaroor dekhta hai) lekin uska
// material color/depth kuch nahi likhta — main camera me bilkul invisible,
// phir bhi shadow map me uski depth banti hai, is liye shadow aata hai.
// (Pehle layer 1 try kiya tha — shadow camera layer 1 ko ignore karta hai,
// is liye sirf gun ka shadow aa raha tha, player ka nahi.)
function createLocalShadowBody() {
    if (localShadowBody) return;
    try {
        if (typeof createSteveCharacter !== 'function' || !scene) return;
        const steveChar = createSteveCharacter('local', true);
        const body = steveChar.group;
        // 💪 Pushup — shadow body bhi let-ta hai (rotation.x + yaw).
        // 'YXZ' order: yaw pehle (vertical), phir pitch (face-down) —
        // warna body right ki taraf roll ho jati hai (jaise doosre players).
        body.rotation.order = 'YXZ';
        body.traverse((child) => {
            if (child.isMesh && child.visible) {
                child.castShadow = true;
                // Invisible body — na rang, na depth (kuch block nahi karta).
                // Skin wale parts ki material ARRAY hoti hai (har face ki
                // alag material) — array par colorWrite lagane se kuch nahi
                // hota, is liye har material par alag se lagao.
                const mats = Array.isArray(child.material) ? child.material : [child.material];
                mats.forEach((mm) => {
                    if (!mm) return;
                    try { mm.colorWrite = false; } catch (e) {}
                    try { mm.depthWrite = false; } catch (e) {}
                });
            }
        });
        scene.add(body);
        localShadowBody = body;
    } catch (e) {}
}
// Shadow body ko player ke peeche lagao (position + yaw).
function updateLocalShadowBody() {
    if (!localShadowBody || !camera) return;
    try {
        // Jump ke saath body bhi upar jaye — pairon ki height
        // (camera.y - playerHeight). Khade ho to 0, jump me upar.
        // Is se shadow bhi jump karta hai (gun ki tarah).
        const feetY = Math.max(0, camera.position.y - playerHeight);
        // 💪 Pushup — shadow body bhi let jaye (zameen par, bob ke saath).
        // Height in-game editor (G) se set hoti hai (default 0.45).
        const pushY = isDoingPushups ? inGamePushupHeight + Math.sin(pushupPhase) * 0.12 : 0;
        localShadowBody.position.set(camera.position.x, feetY + pushY, camera.position.z);
        localShadowBody.rotation.y = yaw + Math.PI;
        localShadowBody.rotation.x = isDoingPushups ? Math.PI / 2 : 0; // MUNH KE BALL.
    } catch (e) {}
}

// 🔍 MATCHMAKING — PLAY dabao to pehle SEARCHING FOR MATCH chale.
// Time internet ke hisab se: fast ho to kam se kam 2.5s, slow ho to
// server ka jawab aane tak (zyada). Phir MATCH FOUND aaye, phir game start.
// Server na mile to error + RETRY.
function showMatchmaking() {
    if (typeof document === 'undefined') return;
    let overlay = document.getElementById('matchmaking-overlay');
    if (!overlay) {
        overlay = document.createElement('div');
        overlay.id = 'matchmaking-overlay';
        overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.82);z-index:1000000;display:flex;align-items:center;justify-content:center;font-family:monospace;';
        overlay.innerHTML = `
            <style>@keyframes mm-spin { to { transform: rotate(360deg); } }</style>
            <div style="text-align:center;color:#fff;padding:24px;">
                <div id="mm-spinner" style="width:56px;height:56px;margin:0 auto 18px;border:5px solid rgba(255,255,255,0.2);border-top-color:#ffd700;border-radius:50%;animation:mm-spin 1s linear infinite;"></div>
                <div id="mm-title" style="font-size:22px;font-weight:900;color:#ffd700;letter-spacing:1px;">SEARCHING FOR MATCH...</div>
                <div id="mm-sub" style="font-size:13px;color:#aaa;margin-top:8px;">Finding players...</div>
                <div id="mm-map" style="font-size:14px;color:#00ffcc;margin-top:10px;"></div>
                <div id="mm-online" style="font-size:14px;color:#00ff88;margin-top:10px;"></div>
                <button id="mm-cancel" style="margin-top:20px;padding:10px 22px;font-size:14px;font-weight:900;background:#333;color:#fff;border:1px solid #666;border-radius:8px;cursor:pointer;">✕ CANCEL</button>
            </div>`;
        document.body.appendChild(overlay);
        const cancel = document.getElementById('mm-cancel');
        if (cancel) cancel.addEventListener('click', () => { cancelMatchmaking(); });
    }
    overlay.style.display = 'flex';
    const spin = document.getElementById('mm-spinner');
    if (spin) spin.style.display = 'block';
    const title = document.getElementById('mm-title');
    if (title) { title.textContent = 'SEARCHING FOR MATCH...'; title.style.color = '#ffd700'; }
    const sub = document.getElementById('mm-sub');
    if (sub) sub.textContent = 'Finding players...';
    // 🗺️🌍 Picked map + region dikhao (PLAY SETTINGS se).
    try {
        const mmMap = document.getElementById('mm-map');
        if (mmMap) mmMap.textContent = '🗺️ Map: ' + mapName(currentMap) + '  •  🌍 Server: ' + regionName(getSelectedRegion());
    } catch (e) {}
    const cancel = document.getElementById('mm-cancel');
    if (cancel) cancel.style.display = 'inline-block';
    updateMatchmakingOnline(null);
}
function updateMatchmakingOnline(count) {
    if (typeof document === 'undefined') return;
    const el = document.getElementById('mm-online');
    if (!el) return;
    let n = (typeof count === 'number') ? count : null;
    if (n === null) {
        try { n = (typeof wwpPlayers !== 'undefined' && Array.isArray(wwpPlayers)) ? wwpPlayers.filter((p) => p.online).length : 0; } catch (e) { n = 0; }
    }
    el.textContent = n > 0 ? `🟢 ${n} player${n === 1 ? '' : 's'} online` : '';
}
function showMatchFound(info) {
    if (typeof document === 'undefined') return;
    const spin = document.getElementById('mm-spinner');
    if (spin) spin.style.display = 'none';
    const title = document.getElementById('mm-title');
    if (title) { title.textContent = '✅ MATCH FOUND!'; title.style.color = '#00ff88'; }
    const sub = document.getElementById('mm-sub');
    if (sub) sub.textContent = 'Match is starting...';
    const cancel = document.getElementById('mm-cancel');
    if (cancel) cancel.style.display = 'none';
    const n = (info && typeof info.online === 'number') ? info.online : null;
    updateMatchmakingOnline(n);
}
function showMatchmakingError() {
    if (typeof document === 'undefined') return;
    const spin = document.getElementById('mm-spinner');
    if (spin) spin.style.display = 'none';
    const title = document.getElementById('mm-title');
    if (title) { title.textContent = '❌ SERVER NOT FOUND'; title.style.color = '#ff4444'; }
    const sub = document.getElementById('mm-sub');
    if (sub) sub.textContent = 'Check your internet and try again.';
    const cancel = document.getElementById('mm-cancel');
    if (cancel) cancel.textContent = '↩ LOBBY';
    // RETRY button (pehli dafa banao).
    let overlay = document.getElementById('matchmaking-overlay');
    if (overlay && !document.getElementById('mm-retry')) {
        const retry = document.createElement('button');
        retry.id = 'mm-retry';
        retry.textContent = '🔄 RETRY';
        retry.style.cssText = 'margin-top:20px;margin-right:10px;padding:10px 22px;font-size:14px;font-weight:900;background:#00ff88;color:#111;border:none;border-radius:8px;cursor:pointer;';
        retry.addEventListener('click', () => {
            const name = matchmakingName || 'Player';
            hideMatchmaking();
            matchmakingActive = false;
            startMatchmaking(name);
        });
        const cancelBtn = document.getElementById('mm-cancel');
        if (cancelBtn && cancelBtn.parentNode) cancelBtn.parentNode.insertBefore(retry, cancelBtn);
    }
}
function hideMatchmaking() {
    try { const o = document.getElementById('matchmaking-overlay'); if (o) o.style.display = 'none'; } catch (e) {}
    try { const r = document.getElementById('mm-retry'); if (r) r.remove(); } catch (e) {}
}
function cancelMatchmaking() {
    matchmakingCancelled = true;
    matchmakingActive = false;
    hideMatchmaking();
}
function startMatchmaking(playerName) {
    // 👑 Ban / Disable ho to PLAY nahi — pehle hi bata do.
    if (amBanned) { try { showAccountStatusBanner(); } catch (e) {} try { if (typeof lobbyToast === 'function') lobbyToast('🚫 You are BANNED by the admin!'); } catch (e) {} return; }
    if (amDisabled) { try { showAccountStatusBanner(); } catch (e) {} try { if (typeof lobbyToast === 'function') lobbyToast('⛔ Your account is DISABLED by the admin!'); } catch (e) {} return; }
    // 🗺️ Map pick (PLAY SETTINGS): 0 select = trending, 1 = wahi map,
    // saare select = random, kuch select = un me se random.
    try { currentMap = pickMap(); } catch (e) {}
    // 📱 Portrait me matchmaking nahi — pehle phone ghumao (rotate overlay).
    if (typeof isMobile !== 'undefined' && isMobile && typeof isLandscape === 'function' && !isLandscape()) {
        startGameWithPlayer(playerName);
        return;
    }
    if (matchmakingActive) return; // pehle se searching chal rahi hai
    matchmakingActive = true;
    matchmakingCancelled = false;
    matchmakingName = playerName || 'Player';
    const t0 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    showMatchmaking();
    const waitMs = (ms) => new Promise((r) => setTimeout(r, ms));
    const ensureConnected = () => new Promise((resolve) => {
        try {
            if (socket && socket.connected) return resolve(true);
            if (!socket || typeof socket.once !== 'function') return resolve(false);
            let done = false;
            const to = setTimeout(() => { if (!done) { done = true; try { socket.off('connect', onC); } catch (e) {} resolve(false); } }, 6000);
            const onC = () => { if (!done) { done = true; clearTimeout(to); resolve(true); } };
            try { socket.once('connect', onC); } catch (e) { clearTimeout(to); resolve(false); return; }
            try { if (socket.disconnected && typeof socket.connect === 'function') socket.connect(); } catch (e) {}
        } catch (e) { resolve(false); }
    });
    const requestInfo = () => new Promise((resolve) => {
        try {
            if (!socket || !socket.connected || typeof socket.once !== 'function') return resolve(null);
            let done = false;
            const to = setTimeout(() => { if (!done) { done = true; try { socket.off('matchInfo', onI); } catch (e) {} resolve(null); } }, 3000);
            const onI = (d) => { if (!done) { done = true; clearTimeout(to); resolve(d || null); } };
            try { socket.once('matchInfo', onI); } catch (e) { clearTimeout(to); resolve(null); return; }
            try { socket.emit('requestMatchInfo'); } catch (e) {}
        } catch (e) { resolve(null); }
    });
    (async () => {
        const connected = await ensureConnected();
        let info = null;
        if (connected && !matchmakingCancelled) {
            info = await requestInfo();
            // Purana server (requestMatchInfo nahi janta) ho to bhi chalao —
            // socket connected hai to server mil gaya, online count cached se.
            if (!info && socket && socket.connected) info = { online: null, fallback: true };
        }
        if (matchmakingCancelled) return;
        // Kam se kam MATCHMAKING_MIN_MS tak searching dikhao (fast internet par bhi).
        const now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
        const elapsed = now - t0;
        if (elapsed < MATCHMAKING_MIN_MS) await waitMs(MATCHMAKING_MIN_MS - elapsed);
        if (matchmakingCancelled) return;
        if (!connected) {
            showMatchmakingError();
            matchmakingActive = false;
            return;
        }
        showMatchFound(info);
        await waitMs(MATCHMAKING_FOUND_MS);
        if (matchmakingCancelled) return;
        hideMatchmaking();
        matchmakingActive = false;
        startGameWithPlayer(matchmakingName);
    })().catch(() => { try { hideMatchmaking(); } catch (e) {} matchmakingActive = false; });
}

function startGameWithPlayer(name) {
    // 📱 Mobile: portrait (khada phone) me game start NAHI hoga — pehle
    // phone ko landscape (aada) ghumao, phir game khud start ho jayega.
    if (isMobile && !isLandscape()) {
        waitingForLandscape = true;
        waitingPlayerName = name;
        showRotateOverlay();
        return;
    }
    matchmakingActive = false; // 🔍 Matchmaking khatam — game shuru.
    playerName = name;
    // 🎮 Friends ko batao: main game me aa gaya (unki list me 'Game me' + Join milega).
    try { socket.emit('playerState', { inGame: true }); } catch (e) {}
    // ✅ Game me ghus gaye — ready khatam (lobby wapas aao to dobara READY dabana).
    myReady = false;
    try { updateReadyButton(); } catch (e) {}
    try { closeSkinEditor(); } catch (e) {}
    try { removeLobbyCharacter(); } catch (e) {}
    // 🌑 Apne player ka shadow body (pehli baar PLAY par banta hai).
    try { createLocalShadowBody(); } catch (e) {}
    // 🔫 First-person gun ki size lobby wali (lobbyGunScale) — lobby me
    // slider badla ho to game start par nayi size lag jaye.
    if (firstPersonAR9) firstPersonAR9.scale.set(lobbyGunScale, lobbyGunScale, lobbyGunScale);
    if (gun) gun.visible = (currentWeapon === 1);
    if (pistol) pistol.visible = (currentWeapon === 2);
    if (knife) knife.visible = (currentWeapon === 3);
    try { createWeaponBar(); updateWeaponBar(); } catch (e) {}
    try { createEmoteBar(); } catch (e) {} // 😂 Emote bar (Dance/Laugh buttons).
    try { showGameExtras(); } catch (e) {}
    const overlay = document.getElementById('name-overlay');
    if (overlay) overlay.remove();

    setupExitButton();
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) logoutBtn.style.display = 'block';
    const exitBtn = document.getElementById('exit-btn');
    if (exitBtn) exitBtn.style.display = 'block';

    if (socket && typeof socket.connect === 'function' && socket.disconnected) {
        try { socket.connect(); } catch (e) {}
    }

    gameStarted = true;
    // 🗺️ Custom map select ho (PLAY SETTINGS) to game usi map par chale —
    // blocks load karo, player ko custom map par spawn karo.
    try {
        const _cm = (typeof currentMap === 'string' && currentMap) ? currentMap : null;
        if (_cm && loadCustomMapForGame(_cm)) {
            const _rp = customMapRespawnPoint();
            if (camera) camera.position.set(_rp.x, _rp.y + playerHeight, _rp.z);
            const _team = customMapMyTeam();
            if (_team) {
                try { showGameNotification(_team === 'blue' ? '🔵 You are on the BLUE TEAM!' : '🔴 You are on the RED TEAM!'); } catch (e) {}
            }
            // 🏃 Parkour map — haath me bas knife, gun/pistol gayab.
            if (isParkourMap) {
                currentWeapon = 3;
                if (gun) gun.visible = false;
                if (pistol) pistol.visible = false;
                if (knife) knife.visible = true;
                try { updateWeaponBar(); updateHUD(); } catch (e) {}
                try { showGameNotification('🏃 PARKOUR — knife only, zero damage! R = reset (time 0), Q = checkpoint. Reach the finish fast!'); } catch (e) {}
                // 🏃 Parkour me emote bar + kill/death panel gayab.
                try { const _eb2 = document.getElementById('emote-bar'); if (_eb2) _eb2.style.display = 'none'; } catch (e) {}
                try { const _sd = document.getElementById('score-dots'); if (_sd) _sd.style.display = 'none'; } catch (e) {}
                if (myEmote) stopEmote();
                parkourRunStartAt = performance.now(); // ⏱️ Run ka time yahin se.
                parkourBestMs = 0;
            }
            // 🔵🔴 5v5 — server se team lo (balance 50/50, room full = 10).
            try { socket.emit('joinMatch', { teamMap: !!(customMapBlueSpawns.length || customMapRedSpawns.length), parkour: isParkourMap }); } catch (e) {}
            if (velocity) velocity.set(0, 0, 0);
            canJump = true;
            // 🛡️ Safety net — spawn achi jagah hai, yahin se shuru karo.
            try { if (!lastGoodPos) lastGoodPos = new THREE.Vector3(); if (camera) lastGoodPos.copy(camera.position); } catch (e) {}
        } else {
            isCustomMapGame = false;
            isParkourMap = false;
            myTeam = null;
            try { socket.emit('joinMatch', { teamMap: false, parkour: false }); } catch (e) {}
        }
    } catch (e) { isCustomMapGame = false; }
    try { spawnBots(); } catch (e) {} // 🤖 Bots spawn (map load ke baad).
    // 🏁 Naye match ke stats fresh (pichle match ke pending nahi aane chahiye).
    matchKills = 0; matchDeaths = 0; matchShots = 0; matchHits = 0; killChain = 0; lastKillAt = 0;
    matchPendingXP = 0; matchPendingCoins = 0; myMatchStats = null; matchResultsData = null; matchRewardsCommitted = false;
    // Pehle apni skin bhejo, phir naam — taake newPlayer broadcast me
    // skin pehle se aa jaye aur doosre players ko sahi skin dikhe.
    try { sendMySkinToServer(); } catch (e) {}
    socket.emit('setPlayerName', playerName);
    // 🌍 W.W.P — PLAY wale naam se profile bhi bhejo.
    try { sendMyProfileToServer(); } catch (e) {}
    updateHUD();

    if (isMobile) {
        setupMobileControls();
        isLocked = true;
    } else {
        const blocker = document.getElementById('blocker');
        if (blocker) { blocker.style.display = 'none'; }
        document.body.requestPointerLock();
    }
}

function triggerHitMarker(isHeadshot = false) {
    let crosshair = document.getElementById('crosshair');
    if (!crosshair) return;

    crosshair.style.backgroundColor = '#ff0000';
    crosshair.style.transform = 'translate(-50%, -50%) rotate(45deg) scale(1.6)';
    crosshair.style.boxShadow = isHeadshot ? '0 0 10px #ff0000, 0 0 20px #ff0000' : '0 0 8px #ff3300';

    setTimeout(() => {
        crosshair.style.backgroundColor = '#00ff00';
        crosshair.style.transform = 'translate(-50%, -50%) rotate(0deg) scale(1)';
        crosshair.style.boxShadow = 'none';
    }, 100);

    const popup = document.createElement('div');
    popup.innerText = isHeadshot ? "🎯 HEADSHOT!" : "💥 HIT";
    popup.style.position = 'fixed';
    popup.style.top = '46%';
    popup.style.left = '52%';
    popup.style.transform = 'translate(-50%, -50%)';
    popup.style.color = isHeadshot ? '#ff0000' : '#ffcc00';
    popup.style.fontSize = isHeadshot ? '20px' : '14px';
    popup.style.fontWeight = 'bold';
    popup.style.fontFamily = 'monospace';
    popup.style.pointerEvents = 'none';
    popup.style.zIndex = '999';
    popup.style.textShadow = '1px 1px 2px #000';
    document.body.appendChild(popup);

    setTimeout(() => { popup.remove(); }, 350);
}

// ⭐ Kill points popup — HIT/HEADSHOT wali jagah (crosshair ke paas) par
// points dikhte hain: KILL +15, HEADSHOT +5, MID-AIR +5 (jo bhi laga ho).
function showKillPointsPopup(isHeadshot, isMidAir, isShooterMidAir, isBackstab, chain) {
    const popup = document.createElement('div');
    const c = Math.max(1, chain || 1);
    const chainName = c === 2 ? 'DOUBLE KILL' : c === 3 ? 'TRIPLE KILL' : c === 4 ? 'QUAD KILL' : c >= 5 ? 'RAMPAGE' : 'KILL';
    let html = '<div style="color:#ffd700;">' + chainName + ' +' + (15 * c) + '</div>';
    if (isHeadshot) html += '<div style="color:#ff4444;">HEADSHOT +5</div>';
    if (isMidAir) html += '<div style="color:#00d2ff;">MID-AIR +5</div>';
    if (isShooterMidAir) html += '<div style="color:#7dd3fc;">AIR KILL +5</div>';
    if (isBackstab) html += '<div style="color:#ff8800;">🔪 180° +100</div>';
    popup.innerHTML = html;
    popup.style.position = 'fixed';
    popup.style.top = '46%';
    popup.style.left = '52%';
    popup.style.transform = 'translate(-50%, -50%)';
    popup.style.fontSize = '16px';
    popup.style.fontWeight = 'bold';
    popup.style.fontFamily = 'monospace';
    popup.style.textAlign = 'center';
    popup.style.lineHeight = '1.4';
    popup.style.pointerEvents = 'none';
    popup.style.zIndex = '999';
    popup.style.textShadow = '1px 1px 2px #000';
    document.body.appendChild(popup);
    setTimeout(() => { popup.remove(); }, 1200);
}

function init() {
    clock = new THREE.Clock();

    scene = new THREE.Scene();
    // 🌇 Background lobby jaisa hai — sunset sky + trees/mountains, ye sab
    // buildGameEnvironment() lagata hai (neeche, createMap ke baad).
    // Raat wala dark background (0x0a0a1a) aur night-sky.png hata diye.

    camera = new THREE.PerspectiveCamera(90, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(0, playerHeight, 0);

    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    document.body.appendChild(renderer.domElement);

    // 💡 Brightness lobby jitni (Ambient 0.5 + Directional 0.7) — pehle
    // raat wali thi (0.4 / 0.5), is liye game andhera lagta tha.
    // Refs day/night cycle (updateDayNight) ke liye save karo.
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    gameAmbientLight = ambientLight;
    scene.add(ambientLight);
    scene.add(new THREE.HemisphereLight(0xbfd9ff, 0x3a2f22, 0.3)); // 🌤️ Soft sky/ground fill — kam flat, zyada realistic.

    const dirLight = new THREE.DirectionalLight(0xffffff, 0.7);
    gameDirLight = dirLight;
    dirLight.position.set(50, 100, 50);
    dirLight.castShadow = true;
    // 🌑 Shadow camera — player ke aas-paas 160m (crisp shadows), 2048 map.
    // updateDayNight is light ko player ke peeche (sun/moon ki direction me)
    // rakhta hai aur target player ki zameen par, taake shadows hamesha
    // player ke aas-paas hon (poora arena cover karna blurry hota).
    dirLight.shadow.mapSize.set(2048, 2048);
    dirLight.shadow.camera.left = -80;
    dirLight.shadow.camera.right = 80;
    dirLight.shadow.camera.top = 80;
    dirLight.shadow.camera.bottom = -80;
    dirLight.shadow.camera.near = 10;
    dirLight.shadow.camera.far = 500;
    dirLight.shadow.camera.updateProjectionMatrix();
    scene.add(dirLight);
    scene.add(dirLight.target);

    createMap();
    buildGameEnvironment();
    createGun();
    createPistol();
    createKnife();
    loadEquippedGuns();
    applyEquippedGuns();
    injectWeaponBarStyles();
    createWeaponBar();
    switchWeapon(1);

    if (!isMobile) { setupPointerLock(); }
    // 📱 Mobile: landscape lock overlay (portrait me "rotate it" dikhe)
    // + mobile lobby layout (desktop lobby chhoti screen par fit ho).
    // Viewport meta: pinch-zoom band (game screen hilna nahi chahiye).
    // Real viewport height (--vh) naapo taake bottom cut na ho.
    if (isMobile) {
        try { setMobileVh(); } catch (e) {}
        try {
            let _vp = document.querySelector('meta[name="viewport"]');
            if (_vp) _vp.setAttribute('content', 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover');
        } catch (e) {}
        try { setupRotateOverlay(); } catch (e) {} try { injectMobileLobbyStyles(); } catch (e) {}
    }

    window.addEventListener('resize', onWindowResize);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    
    window.addEventListener('mousedown', (e) => {
        if (!isLocked || isDeadLocal || !gameStarted) return;
        // 🧱 MAP EDITOR mode — right click = block lagao, left click = block hatao.
        // 👁️ Preview mode me editing band (sirf dekhna).
        if (isEditorMode) {
            if (editorPreview) return;
            if (e.button === 2) editorPlaceBlock();
            else if (e.button === 0) editorRemoveBlockAtCursor();
            return;
        }
        if (e.button === 0) {
            isMouseHeld = true; lastAutoShotTime = performance.now();
            shoot(e); // 🔫 AR-9 ki awaz shoot() me bajti hai (pehli goli).
        } 
        else if (e.button === 2) { 
            // 🔭 VITA haath me ho to sniper scope, warna halka ADS zoom.
            if (currentWeapon === 1 && equippedGun1 === 'vita') {
                setScope(true);
            } else {
                isAiming = true; 
                camera.fov = aimedFOV;
                camera.updateProjectionMatrix();
            }
        }
    });

    window.addEventListener('mouseup', (e) => {
        if (e.button === 0) { isMouseHeld = false; stopAutoShotSounds(); } // 🔫 AR-9: chorte hi awaz TURANT band.
        if (e.button === 2) { 
            if (isScoped) { setScope(false); }
            else {
                isAiming = false; 
                camera.fov = normalFOV;
                camera.updateProjectionMatrix();
            }
        }
    });

    window.addEventListener('contextmenu', (e) => e.preventDefault());

    socket.on('currentPlayers', (serverPlayers) => {
        Object.keys(serverPlayers).forEach((id) => {
            if (id === socket.id) return;
            createOtherPlayerMesh(id, serverPlayers[id]);
        });
    });

    socket.on('newPlayer', (data) => {
        createOtherPlayerMesh(data.id, data.player);
    });

    // 🎨 Kisi doosre player ne skin badli — uski apni skin us par lagao.
    socket.on('playerSkinChanged', (data) => {
        const p = otherPlayers[data.id];
        if (p) applyPlayerSkin(p, data.skin);
    });

    // 🎨 Kisi doosre player ne GUN SKIN badli — uski gun par lagao (live).
    socket.on('gunSkinsChanged', (data) => {
        try {
            const p = otherPlayers[data.id];
            if (!p || !data || !data.gunSkins) return;
            p.gunSkins = data.gunSkins;
            applyOtherPlayerGunSkin(data.id);
        } catch (e) {}
    });

    // 🎨 Socket connect/reconnect hote hi apni skin dobara bhejo.
    // EXIT ke baad socket disconnect hota hai; PLAY par connect async
    // hota hai, is liye join par bheji hui skin kabhi kabhi nahi
    // pahunchti. Connect handler se skin hamesha server tak jati hai.
    socket.on('connect', () => {
        try { sendMySkinToServer(); } catch (e) {}
        // 🎨 Gun skins bhi dobara bhejo (doosre players ko dikhen).
        try { sendMyGunSkinsToServer(); } catch (e) {}
        // 🌍 W.W.P — profile bhi dobara bhejo (naam, #ID, PFP).
        try { sendMyProfileToServer(); } catch (e) {}
    });

    // 🌍 W.W.P — server se PERMANENT players ki list aayi (naam, #ID, PFP,
    // profile, online). Local backup se merge karo (ek dafa login = hamesha list me).
    socket.on('playersList', (list) => {
        try { mergeWWPList(list); } catch (e) { try { wwpPlayers = Array.isArray(list) ? list : []; } catch (e2) { wwpPlayers = []; } }
        try { renderWWPList(); } catch (e) {}
        // 👑 Player popup khula ho to uska status bhi refresh karo (Ban/Disable ke baad).
        try {
            if (wwpPopupKey) {
                const p = (wwpPlayers || []).find((x) => String(x.key || '') === String(wwpPopupKey));
                if (p) renderWWPPlayerPopup(p);
            }
        } catch (e) {}
    });
    // 🆔 Meri #ID kisi aur player ki ID se takra gayi — nayi ID banao, dobara bhejo.
    socket.on('playerIdTaken', () => {
        try {
            const nid = generatePlayerId();
            myPlayerId = nid;
            myPlayerIdAccount = skinAccountId;
            try { localStorage.setItem(playerIdKey(), nid); } catch (e) {}
            try { updateMyIdDisplay(); } catch (e) {}
            try { sendMyProfileToServer(); } catch (e) {}
        } catch (e) {}
    });

    socket.on('chatMessage', (data) => {
        if (data.id) {
            if (shownChatIds.has(data.id)) return;
            shownChatIds.add(data.id);
            if (shownChatIds.size > 200) shownChatIds.clear();
        }
        const _now = Date.now();
        if (data.name === playerName && data.message === lastLocalChatText && _now - lastLocalChatTime < 5000) return;
        const _key = data.name + '\0' + data.message;
        if (_key === lastServerChatKey && _now - lastServerChatTime < 2000) return;
        lastServerChatKey = _key;
        lastServerChatTime = _now;
        appendChatMessage(data.name, data.message, 'white');
    });

    // 🏁 Kisi ka parkour score/best time aaya — Tab panel ke liye save.
    socket.on('parkourScoreUpdate', (data) => {
        try {
            const p = otherPlayers[data.id];
            if (p) {
                p.score = data.coins || 0;
                p.parkourBestMs = data.bestMs || 0;
                if (data.name) p.name = data.name;
                if (data.playerId) p.playerId = data.playerId;
            }
            if (tabScoreboardOpen) renderTabScoreboard();
        } catch (e) {}
    });

    socket.on('playerJoinedNotif', (name) => {
        appendChatMessage('', `${name} Joined the game`, '#00ff00');
    });

    socket.on('playerLeftNotif', (name) => {
        appendChatMessage('', `${name} Left the game`, '#ff3333');
    });

    socket.on('gameNotification', (msg) => { showGameNotification(msg); });

    socket.on('timerUpdate', (totalSeconds) => {
        // 🎉 GG / match khatam panel ke dauran time 00:00 par atka rahega.
        if (matchResultsOpen) {
            matchTimerString = '00:00';
            updateHUD();
            return;
        }
        const mins = Math.floor(totalSeconds / 60);
        const secs = totalSeconds % 60;
        matchTimerString = totalSeconds <= 0 ? '00:00' : `${mins}:${secs < 10 ? '0' : ''}${secs}`;
        updateHUD();
        // 🌞🌙 Day/night SYNC — server ke match timer se sab players ko
        // ek hi time dikhe (raat ho to sab ko raat, din ho to sab ko din).
        // Match 600s = cycle 600s, is liye gameTime = 600 - matchTimeLeft.
        // Har second server se set hota hai (join karte hi bhi mil jata hai);
        // beech me local gameTime += dt se smooth chalta hai.
        try {
            const t = Math.max(0, Math.min(DAY_NIGHT_CYCLE, Number(totalSeconds) || 0));
            gameTime = DAY_NIGHT_CYCLE - t;
        } catch (e) {}
    });

    socket.on('playerStatsUpdate', (data) => {
        // ⭐ Kill = 15 XP + 100 coins, Headshot kill = +5 XP,
        // Mid-air kill (target hawa me) = +5 XP. Death = 10 XP + 10 coins.
        // (sirf tab jab count barhe — double-award nahi hota).
        // 🏁 MATCH REWARDS PENDING — ye sab match end par save honge.
        // Beech me match chhor diya (EXIT/disconnect) to pending zaya
        // ho jata hai (save nahi hota). Is liye yahan sirf pending me
        // jama karo, totalCoins/totalXP abhi mat badhao.
        if (data.attackerId === socket.id && typeof data.attackerKills === 'number' && data.attackerKills > myKills) {
            const newKills = data.attackerKills - myKills;
            matchKills += newKills;
            matchPendingCoins += 100 * newKills;
            // 🔥 Multi-kill chain — 5s ke andar dobara kill to chain barhe:
            // 1st kill 15, double kill 30, triple kill 45, quad kill 60...
            const _now = performance.now();
            killChain = (_now - lastKillAt <= KILL_CHAIN_WINDOW_MS) ? killChain + newKills : newKills;
            lastKillAt = _now;
            let xpGain = 15 * killChain;
            if (data.isHeadshot) { xpGain += 5; }
            if (data.isMidAir) { xpGain += 5; }
            if (data.isShooterMidAir) { xpGain += 5; } // 🦅 Hum hawa me reh ke marein.
            if (data.isBackstab) { xpGain += 100; } // 🔪 180° — peeche se mara.
            matchPendingXP += xpGain;
            // Points HIT/HEADSHOT wali jagah (crosshair ke paas) par dikhao.
            try {
                if (typeof showKillPointsPopup === 'function') showKillPointsPopup(!!data.isHeadshot, !!data.isMidAir, !!data.isShooterMidAir, !!data.isBackstab, killChain);
            } catch (e) {}
        }
        if (data.targetId === socket.id && typeof data.targetDeaths === 'number' && data.targetDeaths > myDeaths) {
            const newDeaths = data.targetDeaths - myDeaths;
            matchDeaths += newDeaths;
            matchPendingCoins += 10 * newDeaths;
            matchPendingXP += 10 * newDeaths;
            killChain = 0; lastKillAt = 0; // 💀 Mar gaye — kill chain khatam.
        }
        if (data.targetId === socket.id) { myDeaths = data.targetDeaths; }
        if (data.attackerId === socket.id) { myKills = data.attackerKills; }
        updateHUD();
    });

    // 🔵🔴 5v5 TEAM — server ne team di (balance 50/50) ya ROOM FULL.
    socket.on('joinMatchResult', (data) => {
        try {
            if (!data) return;
            if (!data.ok && data.reason === 'room-full') {
                try { showGameNotification('🚫 ROOM FULL! Blue 5 + Red 5 = 10 players already in.'); } catch (e) {}
                try { if (gameStarted) exitToLobby(); } catch (e) {}
                try { lobbyToast('🚫 ROOM FULL — 5v5 (10 players) already in. Try again in a bit.'); } catch (e) {}
                return;
            }
            if (data.team === 'blue' || data.team === 'red') {
                const changed = myTeam !== data.team;
                myTeam = data.team;
                if (gameStarted && isCustomMapGame) {
                    // Apni team ke square par spawn karo.
                    const rp = customMapTeamSpawnPoint(myTeam);
                    if (rp && camera) camera.position.set(rp.x, rp.y + playerHeight, rp.z);
                    try { showGameNotification((myTeam === 'blue' ? '🔵 BLUE TEAM' : '🔴 RED TEAM') + ' — Blue ' + (data.blue || 0) + '/5 • Red ' + (data.red || 0) + '/5'); } catch (e) {}
                }
            }
        } catch (e) {}
    });

    // 🏁 MATCH KHATAM (server timer 0 hua) — rewards save karo, stats
    // server ko bhejo (accuracy ke liye), results panel dikhao.
    // Lobby me ho to ignore karo (tum match me nahi the).
    socket.on('matchEnded', () => {
        // 🌌 Editor alag void hai — match khatam editor/playtest me nahi
        // aana chahiye (gameStarted editor me bhi true hota hai).
        if (!gameStarted || isEditorMode) return;
        try {
            const stats = { kills: matchKills, deaths: matchDeaths, coins: matchPendingCoins, shots: matchShots, hits: matchHits };
            myMatchStats = stats;
            commitMatchRewards();
            try { socket.emit('matchStats', stats); } catch (e) {}
            // Agle match ke liye counters reset (panel ke liye stats capture kar liye).
            matchKills = 0; matchDeaths = 0; matchShots = 0; matchHits = 0; killChain = 0; lastKillAt = 0;
            matchPendingXP = 0; matchPendingCoins = 0;
            matchResultsData = null;
            showGGThenResults(); // 🎉 Pehle GG animation (4s), phir full screen panel.
        } catch (e) {}
    });
    // 🏆 Server se leaderboard aaya (rank, naam, #ID, K/D, KDR, coins, accuracy).
    socket.on('matchResults', (board) => {
        try {
            matchResultsData = Array.isArray(board) ? board : [];
            if (matchResultsOpen) renderMatchResults(matchResultsData);
        } catch (e) {}
    });
    // 🏁 Disconnect (network ya EXIT) — beech me chhor diya, pending rewards zaya.
    socket.on('disconnect', () => {
        try { discardMatchRewards(); } catch (e) {}
    });
    // 👑 ADMIN — Ban / Disable (server ne kick kiya).
    socket.on('youAreBanned', () => {
        try {
            amBanned = true; amDisabled = false;
            try { saveAccountStatus('banned'); } catch (e) {}
            try { socket.disconnect(); } catch (e) {}
            try { if (gameStarted) exitToLobby(); } catch (e) {}
            try { showAccountStatusBanner(); } catch (e) {}
            try { updatePlayButtonsDisabled(); } catch (e) {}
            try { if (typeof lobbyToast === 'function') lobbyToast('🚫 YOU ARE BANNED by the admin!'); } catch (e) {}
        } catch (e) {}
    });
    socket.on('youAreDisabled', () => {
        try {
            amDisabled = true; amBanned = false;
            try { saveAccountStatus('disabled'); } catch (e) {}
            try { socket.disconnect(); } catch (e) {}
            try { if (gameStarted) exitToLobby(); } catch (e) {}
            try { showAccountStatusBanner(); } catch (e) {}
            try { updatePlayButtonsDisabled(); } catch (e) {}
            try { if (typeof lobbyToast === 'function') lobbyToast('⛔ YOU ARE DISABLED by the admin!'); } catch (e) {}
        } catch (e) {}
    });
    // ✅ Profile accept ho gayi (ban/disable nahi hai) — purana flag saaf
    // karo, PLAY wapas enable karo (unban/enable ke baad).
    socket.on('profileAccepted', () => {
        try {
            amBanned = false; amDisabled = false;
            try { saveAccountStatus(''); } catch (e) {}
            try { hideAccountStatusBanner(); } catch (e) {}
            try { updatePlayButtonsDisabled(); } catch (e) {}
        } catch (e) {}
    });
    // 🎁 GIFT RECEIVED — admin ne diamonds/coins/skin/character bheja.
    socket.on('giftReceived', (gift) => {
        try {
            if (!gift || typeof gift !== 'object') return;
            const from = String(gift.from || 'Admin');
            if (gift.type === 'diamonds') {
                const amt = Math.floor(Number(gift.amount) || 0);
                if (amt > 0) { try { awardDiamonds(amt); } catch (e) {} }
                try { showGameNotification('🎁 ' + from + ' sent you ' + amt + ' 💎!'); } catch (e) {}
                try { if (typeof lobbyToast === 'function') lobbyToast('🎁 ' + from + ' sent you ' + amt + ' 💎!'); } catch (e) {}
            } else if (gift.type === 'coins') {
                const amt = Math.floor(Number(gift.amount) || 0);
                if (amt > 0) { try { awardCoins(amt); } catch (e) {} }
                try { showGameNotification('🎁 ' + from + ' sent you ' + amt + ' 🪙!'); } catch (e) {}
                try { if (typeof lobbyToast === 'function') lobbyToast('🎁 ' + from + ' sent you ' + amt + ' 🪙!'); } catch (e) {}
            } else if (gift.type === 'skin' || gift.type === 'character') {
                addGiftedSkin(gift);
                if (gift.type === 'character') {
                    // Character = foran equip ho jaye (skin bhi gifts me aa gayi).
                    const list = loadGiftedSkins();
                    const idx = list.findIndex((g) => String(g.code || '') === String(gift.skinCode || '') && String(g.id || '') === String(gift.skinId || ''));
                    if (idx >= 0) { try { equipGiftedSkin(idx); } catch (e) {} }
                }
                try { showGameNotification('🎁 ' + from + ' sent you ' + String(gift.skinName || 'Skin') + (gift.type === 'character' ? ' character' : ' skin') + '!'); } catch (e) {}
                try { if (typeof lobbyToast === 'function') lobbyToast('🎁 ' + from + ' sent you ' + String(gift.skinName || 'Skin') + (gift.type === 'character' ? ' character' : ' skin') + ' sent! Check INVENTORY → GIFTS.'); } catch (e) {}
                try { if (inventoryOpen) renderInventoryPanel(); } catch (e) {}
            }
        } catch (e) {}
    });
    // 👑 ADMIN — gift bheja gaya (FREE hai — admin ke balance se nahi kat-ta).
    socket.on('giftSent', (data) => {
        try {
            if (!data || !data.gift) return;
            const g = data.gift;
            const who = data.where === 'pending' ? ' (was offline, will get it on login)' : '';
            if (g.type === 'diamonds') {
                const amt = Math.floor(Number(g.amount) || 0);
                try { if (typeof lobbyToast === 'function') lobbyToast('✅ ' + amt + ' 💎 sent!' + who); } catch (e) {}
            } else if (g.type === 'coins') {
                const amt = Math.floor(Number(g.amount) || 0);
                try { if (typeof lobbyToast === 'function') lobbyToast('✅ ' + amt + ' 🪙 sent!' + who); } catch (e) {}
            } else {
                try { if (typeof lobbyToast === 'function') lobbyToast('✅ ' + String(g.skinName || 'Skin') + (g.type === 'character' ? ' character' : ' skin') + ' sent!' + who); } catch (e) {}
            }
        } catch (e) {}
    });
    socket.on('giftFailed', (data) => {
        try {
            const r = (data && data.reason) || 'unknown';
            const msg = r === 'not-admin' ? 'Only the admin can send gifts.' : r === 'no-player' ? 'Player not found.' : r === 'bad-amount' ? 'Invalid amount.' : r === 'bad-skin' ? 'Skin code is wrong.' : 'Gift was not sent.';
            if (typeof lobbyToast === 'function') lobbyToast('❌ ' + msg);
        } catch (e) {}
    });
    socket.on('adminActionDone', (data) => {
        try {
            // W.W.P list server se update hogi (playersList broadcast) — popup bhi refresh hoga.
            if (typeof lobbyToast === 'function') lobbyToast('✅ Action done.');
        } catch (e) {}
    });
    socket.on('adminActionFailed', (data) => {
        try {
            const r = (data && data.reason) || 'unknown';
            const msg = r === 'not-admin' ? 'Only the admin can do this.' : r === 'no-player' ? 'Player not found.' : r === 'self' ? 'You cannot ban/disable yourself.' : 'Action failed.';
            if (typeof lobbyToast === 'function') lobbyToast('❌ ' + msg);
        } catch (e) {}
    });
    // 🗑️ Remove from W.W.P — server ka jawab (adminRemovePlayer).
    socket.on('adminRemovePlayerResult', (data) => {
        try {
            const ok = !!(data && data.ok);
            if (ok) {
                const nm = String((data && data.name) || (pendingWWPRemove && pendingWWPRemove.name) || 'Player');
                const pid = String((data && data.playerId) || (pendingWWPRemove && pendingWWPRemove.playerId) || '??????');
                pendingWWPRemove = null;
                if (typeof lobbyToast === 'function') lobbyToast('✅ ' + nm + ' (#' + pid + ') was removed from W.W.P.');
            } else {
                const r = (data && data.reason) || 'unknown';
                // Server ne mana kiya — player wapas lao (optimistic remove wapas).
                const back = pendingWWPRemove && pendingWWPRemove.profile;
                if (back && !(wwpPlayers || []).some((x) => x && String(x.key || '') === String(back.key || ''))) {
                    wwpPlayers = (wwpPlayers || []).concat([back]);
                    try { if (typeof wwpPermanent !== 'undefined' && wwpPermanent) { wwpPermanent[back.key] = back; saveWWPPermanent(); } } catch (e) {}
                }
                pendingWWPRemove = null;
                const msg = r === 'not-admin' ? 'Only the admin can remove players.' : r === 'no-player' ? 'Player not found.' : r === 'self' ? 'You cannot remove yourself from W.W.P.' : 'Player was not removed.';
                if (typeof lobbyToast === 'function') lobbyToast('❌ ' + msg);
                try { renderWWPList(); } catch (e) {}
            }
        } catch (e) {}
    });
    // 🗑️ Admin ne tumhe W.W.P se nikal diya (tum online ho) — dobara login par wapas aao ge.
    socket.on('wwpRemoved', () => {
        try { showGameNotification('🗑️ The admin removed you from W.W.P — log in again to come back.'); } catch (e) {}
        try { if (typeof lobbyToast === 'function') lobbyToast('🗑️ The admin removed you from W.W.P — log in again to come back.'); } catch (e) {}
    });
    // 👥 FRIENDS — server se friends list + incoming requests aati hain.
    socket.on('friendsUpdate', (data) => {
        try {
            if (!data || typeof data !== 'object') return;
            if (Array.isArray(data.friends)) friendsList = data.friends;
            if (Array.isArray(data.requests)) friendRequests = data.requests;
            updateFriendsBadge();
            if (friendsOpen) renderFriendsPanel();
        } catch (e) {}
    });
    socket.on('friendRequestReceived', (data) => {
        try {
            if (!data || !data.from) return;
            const f = data.from;
            if (!friendRequests.some((x) => String(x.key || '') === String(f.key || ''))) friendRequests.push(f);
            updateFriendsBadge();
            const nm = String(f.name || 'Player');
            const pid = String(f.playerId || '??????');
            try { showGameNotification('📩 New friend request: ' + nm + ' (#' + pid + ')'); } catch (e) {}
            try { if (typeof lobbyToast === 'function') lobbyToast('📩 ' + nm + ' (#' + pid + ') sent you a friend request! Check FRIENDS → F.Req.'); } catch (e) {}
            if (friendsOpen) renderFriendsPanel();
        } catch (e) {}
    });
    socket.on('friendRequestResult', (data) => {
        try {
            const ok = !!(data && data.ok);
            const r = (data && data.reason) || 'unknown';
            if (typeof lobbyToast !== 'function') return;
            if (ok) {
                lobbyToast(r === 'accepted-mutual' ? '🤝 You both sent each other requests — now you are friends!' : 'You have sent a Friend Request');
            } else {
                const msg = r === 'not-found' ? 'No player found with this #ID.' : r === 'already-friends' ? 'Already your friend.' : r === 'already-sent' ? 'You have already sent a friend request' : r === 'self' ? 'You cannot send a request to your own ID.' : r === 'bad-id' ? 'ID must be 6 digits.' : 'Request was not sent.';
                lobbyToast('❌ ' + msg);
            }
        } catch (e) {}
    });
    socket.on('friendRequestAccepted', (data) => {
        try {
            const nm = String((data && data.by && data.by.name) || 'Player');
            const pid = String((data && data.by && data.by.playerId) || '??????');
            try { showGameNotification('🤝 ' + nm + ' (#' + pid + ') accepted your friend request!'); } catch (e) {}
            try { if (typeof lobbyToast === 'function') lobbyToast('🤝 ' + nm + ' (#' + pid + ') accepted your friend request!'); } catch (e) {}
            if (friendsOpen) renderFriendsPanel();
        } catch (e) {}
    });
    socket.on('friendRequestDeclined', (data) => {
        try {
            const nm = String((data && data.by && data.by.name) || 'Player');
            try { if (typeof lobbyToast === 'function') lobbyToast('❌ ' + nm + ' declined your friend request.'); } catch (e) {}
            if (friendsOpen) renderFriendsPanel();
        } catch (e) {}
    });
    // ❌ REMOVE FRIEND — server se result + doosre player ko notification.
    socket.on('removeFriendResult', (data) => {
        try {
            const ok = !!(data && data.ok);
            if (ok) {
                const rm = (data && data.removed) || {};
                const nm = String(rm.name || (pendingRemoveFriend && pendingRemoveFriend.name) || 'Player');
                const pid = String(rm.playerId || (pendingRemoveFriend && pendingRemoveFriend.playerId) || '??????');
                try { if (typeof lobbyToast === 'function') lobbyToast('✅ ' + nm + ' (#' + pid + ') was removed from friends.'); } catch (e) {}
                pendingRemoveFriend = null;
            } else {
                const r = (data && data.reason) || 'unknown';
                // Server ne mana kar diya — friend ko list me wapas lao.
                if (pendingRemoveFriend && pendingRemoveFriend.profile) {
                    const back = pendingRemoveFriend.profile;
                    if (!(friendsList || []).some((f) => f && f.key === back.key)) friendsList = (friendsList || []).concat([back]);
                }
                pendingRemoveFriend = null;
                try { if (typeof lobbyToast === 'function') lobbyToast('❌ Remove failed' + (r === 'not-friends' ? ' — not your friend anymore.' : r === 'save-failed' ? ' — the server could not save friends.json (check the error in the server terminal).' : '.')); } catch (e) {}
            }
            if (friendsOpen) renderFriendsPanel();
        } catch (e) {}
    });
    socket.on('friendRemoved', (data) => {
        try {
            const by = (data && data.by) || {};
            const nm = String(by.name || 'Player');
            const pid = String(by.playerId || '??????');
            try { showGameNotification('❌ ' + nm + ' (#' + pid + ') removed you from friends.'); } catch (e) {}
            try { if (typeof lobbyToast === 'function') lobbyToast('❌ ' + nm + ' (#' + pid + ') removed you from friends.'); } catch (e) {}
            if (friendsOpen) renderFriendsPanel();
        } catch (e) {}
    });
    // 💬 FRIEND CHAT — dost ka message aaya.
    socket.on('friendMessage', (data) => {
        try {
            if (!data || !data.from || typeof data.text !== 'string') return;
            const from = data.from;
            const key = String(from.key || '');
            if (!key) return;
            const text = String(data.text || '').trim();
            if (!text) return;
            if (!Array.isArray(friendChatMessages[key])) loadFriendChatHistory(key);
            friendChatMessages[key].push({ fromKey: key, fromName: String(from.name || 'Player'), text, time: Number(data.time) || Date.now(), mine: false });
            saveFriendChatHistory(key);
            // Isi friend se chat khuli hai to turant dikhao, warna unread + toast.
            if (friendChatKey === key) {
                renderFriendChatMessages();
            } else {
                friendChatUnread[key] = (friendChatUnread[key] || 0) + 1;
                const nm = String(from.name || 'Player');
                try { showGameNotification('💬 ' + nm + ': ' + text.slice(0, 60)); } catch (e) {}
                try { if (typeof lobbyToast === 'function') lobbyToast('💬 ' + nm + ' sent you a message — check FRIENDS → Chat.'); } catch (e) {}
                if (friendsOpen) renderFriendsPanel();
            }
        } catch (e) {}
    });
    // 💬 FRIEND CHAT — mera message gaya ya nahi (offline / not-friends).
    socket.on('friendMessageResult', (data) => {
        try {
            // Server ne jawab diya — delivery timer band karo (deliver ho gaya ya reason mila).
            try { if (friendChatPendingTimer) { clearTimeout(friendChatPendingTimer); friendChatPendingTimer = null; } } catch (e) {}
            const ok = !!(data && data.ok);
            if (ok) return;
            const r = (data && data.reason) || 'unknown';
            const msg = r === 'offline' ? 'Friend is offline — message not sent.' : r === 'not-friends' ? 'Not your friend anymore.' : r === 'not-found' ? 'Friend not found.' : 'Message was not sent.';
            try { if (typeof lobbyToast === 'function') lobbyToast('❌ ' + msg); } catch (e) {}
            try { showGameNotification('❌ ' + msg); } catch (e) {}
        } catch (e) {}
    });
    // 👥 SHARED LOBBY — group badla to side characters dobara banao.
    socket.on('lobbyUpdate', (data) => {
        try {
            if (!data || typeof data !== 'object') return;
            lobbyHostKey = (typeof data.hostKey === 'string' && data.hostKey) ? data.hostKey : null;
            lobbyYouAreHost = !!data.youAreHost;
            lobbyMembers = Array.isArray(data.members) ? data.members : [];
            // Server hi meri ready state ka source hai (group dissolve par false ho jati hai).
            myReady = !!data.youReady;
            renderLobbySideChars();
            updateReadyButton();
            updatePlayButtonsDisabled();
            updateLobbyCharName(); // naam ke saath ✅ / ❌ badlo.
            if (friendsOpen) renderFriendsPanel();
        } catch (e) {}
    });
    // 🎮 PARTY PLAY — sab ready the, host/member ne PLAY dabaya: partyGameStart aaya to game shuru.
    socket.on('partyPlayResult', (data) => {
        try {
            partyPlayPending = false;
            if (data && data.ok) {
                startMatchmaking(myProfileName() || playerName || 'Player');
            } else {
                const r = (data && data.reason) || 'unknown';
                const who = Array.isArray(data && data.notReady) && data.notReady.length ? data.notReady.join(', ') : '';
                try { if (typeof lobbyToast === 'function') lobbyToast(r === 'not-ready' ? ('⏳ Not everyone is ready' + (who ? ' — ' + who + ' is not ready.' : '.')) : '❌ Party did not start.'); } catch (e) {}
                updatePlayButtonsDisabled();
            }
        } catch (e) {}
    });
    socket.on('partyGameStart', (data) => {
        try {
            const by = (data && data.by) || {};
            const nm = String(by.name || 'Player');
            try { if (typeof lobbyToast === 'function') lobbyToast('🎮 Everyone is ready — ' + nm + ' started the game!'); } catch (e) {}
            startMatchmaking(myProfileName() || playerName || 'Player');
        } catch (e) {}
    });
    socket.on('joinLobbyResult', (data) => {
        try {
            const ok = !!(data && data.ok);
            if (ok) {
                const hn = String((data && data.hostName) || 'Friend');
                try { if (typeof lobbyToast === 'function') lobbyToast('🎮 ' + hn + ' lobby — their character stands at the side, yours in the middle!'); } catch (e) {}
            } else {
                const r = (data && data.reason) || 'unknown';
                const msg = r === 'offline' ? 'they are offline.' : r === 'in-game' ? 'they are in a game right now — not in the lobby.' : r === 'lobby-full' ? 'lobby is full — only 4 players can join.' : r === 'already-there' ? 'you are already in their lobby.' : r === 'self' ? 'you cannot join your own lobby.' : 'could not join.';
                try { if (typeof lobbyToast === 'function') lobbyToast('❌ Could not join — ' + msg); } catch (e) {}
            }
            if (friendsOpen) renderFriendsPanel();
        } catch (e) {}
    });
    socket.on('lobbyJoined', (data) => {
        try {
            const by = (data && data.by) || {};
            const nm = String(by.name || 'Player');
            try { showGameNotification('👥 ' + nm + ' joined your lobby!'); } catch (e) {}
            try { if (typeof lobbyToast === 'function') lobbyToast('👥 ' + nm + ' joined your lobby!'); } catch (e) {}
        } catch (e) {}
    });
    socket.on('lobbyLeft', (data) => {
        try {
            const by = (data && data.by) || {};
            const nm = String(by.name || 'Player');
            try { if (typeof lobbyToast === 'function') lobbyToast('🚪 ' + nm + ' left the lobby.'); } catch (e) {}
        } catch (e) {}
    });

    socket.on('playerMoved', (data) => {
        if (otherPlayers[data.id]) {
            const p = otherPlayers[data.id];
            if (p.isDead) return;
            // 🎨 Skin bhi yahin se sync karo — server har playerMoved me
            // poora player object (skin samet) bhejta hai. Agar skin
            // join par miss ho gayi ho (ya badal gayi ho) to yahan se
            // theek ho jati hai; is se skin kabhi purani nahi rehti.
            try {
                if (typeof data.player.skin === 'string' && data.player.skin && data.player.skin !== p.skinCode) {
                    applyPlayerSkin(p, data.player.skin);
                } else if (data.player.skin === '' && p.skinCode !== '') {
                    applyPlayerSkin(p, '');
                }
            } catch (e) {}
            // 📋 Tab panel data — naam, ID, score, best time sync.
            try {
                p.name = data.player.name || p.name;
                p.playerId = data.player.playerId || p.playerId;
                p.kills = data.player.matchKills || 0;
                p.deaths = data.player.matchDeaths || 0;
                p.score = (data.player.matchCoins > 0) ? data.player.matchCoins : (p.kills * 100 + p.deaths * 10);
                p.parkourBestMs = data.player.parkourBestMs || 0;
                p.inGame = data.player.inGame === true;
            } catch (e) {}
            // 🎒 Slot 1 gun (AR-9/VITA) bhi yahin se sync karo — agar
            // player ne inventory se gun badli to uski gun bhi badal jaye.
            try {
                const ng = data.player.gun1;
                if ((ng === 'vita' || ng === 'ar9') && ng !== p.gun1) {
                    setOtherPlayerGun(data.id, ng);
                }
            } catch (e) {}
            
            // ZAMEEN PAR PAIR — asal bug ye tha: crouch me camera 1.0 tak
            // girti hai aur server wahi camera Y bhejta hai, to
            // eyeY - 1.62 seedha use karne se banda 0.62 zameen me ghus
            // jata tha. Is liye mesh ki floor hai: mesh kabhi is se
            // neeche nahi jati — bent legs pair ko upar uthate hain, utna
            // hi drop, bas. Drop/hip/knee ab lobby CROUCH POSE se aate
            // hain (Jimmy khud banata hai), hardcode nahi. Jump/crouch
            // hawa me bhi sahi rehta hai kyunki max() upar wali value
            // (hawa me) ko chhoone nahi deta.
            const crouchDropNow = crouchDrop * inGamePlayerSize * PLAYER_HEIGHT_RATIO * (p.crouchAmount || 0);
            let targetY = Math.max(data.player.y - 1.62, -crouchDropNow);
            // 💪 Pushup — zameen par leta (body zameen se thoda upar + bob).
            // pushupAmount animate me lerp hota hai, is liye smooth aata hai.
            // Height in-game editor (G) se set hoti hai (default 0.45) —
            // kam ho to banda zameen me ghus jata hai.
            const puNow = p.pushupAmount || 0;
            if (puNow > 0.01) {
                targetY = (inGamePushupHeight + (p.pushupBob || 0)) * puNow + targetY * (1 - puNow);
            }
            // Body ka yaw = look yaw (poora banda ghoomta hai, head alag nahi).
            const bodyYaw = data.player.yaw;
            p.mesh.position.set(data.player.x, targetY, data.player.z);
            p.lastYaw = bodyYaw;
            p.mesh.rotation.y = bodyYaw + Math.PI + inGamePlayerRotate * Math.PI / 180;
            p.isMoving = !!data.player.isMoving;
            p.isCrouching = !!data.player.isCrouching;
            p.isDoingPushups = !!data.player.isDoingPushups; // 💪 Pushups.
            const _em = (data.player.emote === 'dance' || data.player.emote === 'laugh') ? data.player.emote : '';
            if (_em !== p.emote) { p.emote = _em; p.emoteTime = 0; } // 😂 Emote sync.
            p.lastPitch = data.player.pitch || 0;

            if (p.nameTag) {
                p.nameTag.position.set(data.player.x, targetY + 2.2, data.player.z);
            }

            if (data.player.isDashing) {
                spawnGhostShade(data.player.x, targetY, data.player.z, bodyYaw);
            }
        }
    });

    socket.on('spawnBlood', (pos) => { spawnBloodSplatter(pos); });

    socket.on('playerDied', (data) => {
        if (data.id === socket.id) {
            if (isScoped) setScope(false); // 🔭 Mar gaye to scope band karo.
            isDeadLocal = true;
            stopAutoShotSounds(); // 🔫 Mar gaye to AR-9 ki awaz band.
            myHealth = 0;
            camera.position.y = 0.4;
            playSound('death');
            showRespawnScreen(3);
        }
        if (otherPlayers[data.id]) {
            const p = otherPlayers[data.id];
            p.isDead = true;
        }
    });

    socket.on('playerRespawned', (data) => {
        if (data.id === socket.id) {
            isDeadLocal = false;
            myHealth = 100;
            bhopBonus = 0;
            bhopChain = 0;
            // 🌙 Respawn = zameen par (landing nahi) — pehle jump karo, phir bhop.
            canJump = true;
            bhopLandUntil = 0; bhopTapArmed = false; bhopJumpUntil = 0; bhopBoostUntil = 0;
            hideRespawnScreen();
            if (isCustomMapGame) {
                const _rp2 = customMapRespawnPoint();
                camera.position.set(_rp2.x, _rp2.y + playerHeight, _rp2.z);
            } else {
                camera.position.set(data.player.x, playerHeight, data.player.z);
            }
        }
        if (otherPlayers[data.id]) {
            const p = otherPlayers[data.id];
            p.isDead = false;
            p.lastYaw = (data.player.yaw || 0);
            p.mesh.rotation.set(0, (data.player.yaw || 0) + Math.PI + inGamePlayerRotate * Math.PI / 180, 0);
            setPlayerScale(p.mesh, inGamePlayerSize);
            p.mesh.position.set(data.player.x, data.player.y - 1.62, data.player.z);
            if (p.lastPos) p.lastPos.copy(p.mesh.position); else p.lastPos = p.mesh.position.clone();
            p.walkPhase = 0; p.walkAmount = 0;
            
            p.mesh.traverse((child) => {
                if (child.userData && child.userData.isGunHitBox) return;
                if (child.isMesh && child.material) {
                    if (Array.isArray(child.material)) {
                        child.material.forEach(m => m.opacity = 1.0);
                    } else {
                        child.material.opacity = 1.0;
                    }
                }
            });
            if (p.nameTag && p.nameTag.material) {
                p.nameTag.material.opacity = 1.0;
                p.nameTag.visible = true;
                // Tag respawn point par wapas aaye — warna wo marne wali
                // jagah par hi reh jata hai jab tak player hile na.
                p.nameTag.position.set(data.player.x, (data.player.y - 1.62) + 2.2, data.player.z);
            }
        }
    });

    socket.on('playerHealthUpdate', (data) => {
        if (data.id === socket.id) {
            myHealth = data.health;
            updateHUD();
        }
    });

    socket.on('playerDisconnect', (id) => {
        if (otherPlayers[id]) {
            if (otherPlayers[id].gunGroup) inGameGunGroups = inGameGunGroups.filter((g) => g !== otherPlayers[id].gunGroup);
            const mesh = otherPlayers[id].mesh;
            scene.remove(mesh);
            if (otherPlayers[id].nameTag) { scene.remove(otherPlayers[id].nameTag); }
            const meshParts = [];
            mesh.traverse(child => { if (child.isMesh) meshParts.push(child); });
            targets = targets.filter(t => !meshParts.includes(t));
            delete otherPlayers[id];
        }
    });
}

// 🎯 Realistic HUD — timer aur K/D panel ko FPS jaisa look do.
// CSS ko JS se inject karte hain taake index.html badle bina style lag jaye.
let hudStylesInjected = false;
function injectHudStyles() {
    if (hudStylesInjected) return;
    if (typeof document === 'undefined') return;
    if (document.getElementById('pointerx-hud-style')) { hudStylesInjected = true; return; }
    const st = document.createElement('style');
    st.id = 'pointerx-hud-style';
    st.textContent = `
#match-timer{background:linear-gradient(180deg,rgba(8,12,26,0.94),rgba(8,12,26,0.80))!important;border:1px solid rgba(255,255,255,0.22)!important;border-bottom:3px solid #ffcc00!important;border-radius:10px!important;padding:6px 22px 8px!important;display:flex;flex-direction:column!important;align-items:center!important;line-height:1.05!important;box-shadow:0 4px 18px rgba(0,0,0,0.55)!important;min-width:110px!important;}
#match-timer .timer-label{font-size:10px!important;letter-spacing:4px!important;color:rgba(255,255,255,0.65)!important;font-weight:bold!important;margin-bottom:3px!important;}
#match-timer .timer-value{font-size:28px!important;font-weight:bold!important;color:#fff!important;font-variant-numeric:tabular-nums!important;}
#score-dots{background:linear-gradient(180deg,rgba(8,12,26,0.94),rgba(8,12,26,0.80))!important;border:1px solid rgba(255,255,255,0.18)!important;border-radius:10px!important;padding:10px 14px!important;gap:6px!important;box-shadow:0 4px 18px rgba(0,0,0,0.55)!important;min-width:160px!important;}
#score-dots .score-row{display:flex!important;justify-content:space-between!important;align-items:center!important;gap:18px!important;}
#score-dots .score-label{font-size:11px!important;letter-spacing:2px!important;color:rgba(255,255,255,0.72)!important;font-weight:bold!important;}
#score-dots .score-value{font-size:18px!important;font-weight:bold!important;font-variant-numeric:tabular-nums!important;}
#score-dots .score-dot{width:8px!important;height:8px!important;border-radius:50%!important;margin-right:7px!important;vertical-align:middle!important;display:inline-block!important;}
/* 🌍 W.W.P list scrollbar — hamesha dikhe (cyan, theme wala), taake list scroll ho to pata chale. */
#wwp-list{scrollbar-width:thin!important;scrollbar-color:#00d2ff rgba(255,255,255,0.08)!important;}
#wwp-list::-webkit-scrollbar{width:10px!important;}
#wwp-list::-webkit-scrollbar-track{background:rgba(255,255,255,0.06)!important;border-radius:5px!important;}
#wwp-list::-webkit-scrollbar-thumb{background:#00d2ff!important;border-radius:5px!important;border:2px solid rgba(0,0,0,0.88)!important;}
#wwp-list::-webkit-scrollbar-thumb:hover{background:#00aacc!important;}
`;
    document.head.appendChild(st);
    hudStylesInjected = true;
}

function updateHUD() {
    // Timer lobby me kyu show ho raha tha: server har second timerUpdate
    // bhejta hai (match chal raha ho ya na ho), aur updateHUD us se
    // timer ka text update karta tha — ab lobby me (gameStarted false)
    // HUD ke saare elements chhupa do aur wapas mat dikhao.
    if (!gameStarted) {
        ['crosshair','hud','score-dots','match-timer','weapon-bar','emote-bar'].forEach((id) => {
            const el = document.getElementById(id);
            if (el) el.style.display = 'none';
        });
        return;
    }
    injectHudStyles();
    let hud = document.getElementById('hud');
    const kdRatio = myDeaths === 0 ? myKills.toFixed(2) : (myKills / myDeaths).toFixed(2);

    if (hud) {
        const ammoText = currentWeapon === 3 ? '—' : '30 / 30';
        // ❤️ Health bar — jitni health, utni bhari hui bar. Zyada = hari,
        // kam = peeli, bohat kam = laal. Number bar ke andar bhi dikhega.
        const hp = Math.max(0, Math.min(100, myHealth));
        const hpColor = hp > 50 ? '#00ff66' : (hp > 25 ? '#ffcc00' : '#ff3333');
        hud.innerHTML = `PLAYER: ${playerName}<br>` +
            `<span style="display:inline-flex;align-items:center;gap:8px;vertical-align:middle;">` +
            `<span style="font-size:11px;letter-spacing:1px;">HEALTH</span>` +
            `<span style="display:inline-block;width:180px;height:16px;background:rgba(0,0,0,0.65);border:2px solid rgba(255,255,255,0.7);border-radius:8px;overflow:hidden;vertical-align:middle;">` +
            `<span style="display:block;height:100%;width:${hp}%;background:${hpColor};transition:width 0.25s ease;"></span></span>` +
            `<b style="color:${hpColor};">${hp}</b></span> | AMMO: ${ammoText}`;
    }

    let dots = document.getElementById('score-dots');
    if (!dots) {
        dots = document.createElement('div');
        dots.id = 'score-dots';
        dots.style.position = 'absolute';
        dots.style.top = '20px';
        dots.style.left = '20px';
        dots.style.display = 'flex';
        dots.style.flexDirection = 'column';
        dots.style.gap = '4px';
        dots.style.fontFamily = 'monospace';
        dots.style.fontSize = '16px';
        dots.style.fontWeight = 'bold';
        dots.style.textShadow = '2px 2px black';
        dots.style.zIndex = '100';
        dots.style.pointerEvents = 'none';
        document.body.appendChild(dots);
    }
    
    let timerEl = document.getElementById('match-timer');
    if (!timerEl) {
        timerEl = document.createElement('div');
        timerEl.id = 'match-timer';
        timerEl.style.position = 'absolute';
        timerEl.style.top = '20px';
        timerEl.style.left = '50%';
        timerEl.style.transform = 'translateX(-50%)';
        timerEl.style.background = '#000';
        timerEl.style.color = '#fff';
        timerEl.style.padding = '8px 28px';
        timerEl.style.fontFamily = 'monospace';
        timerEl.style.fontSize = '28px';
        timerEl.style.fontWeight = 'bold';
        timerEl.style.zIndex = '100';
        timerEl.style.pointerEvents = 'none';
        document.body.appendChild(timerEl);
    }
    timerEl.innerHTML = `<span class="timer-label">TIME</span><span class="timer-value">${matchTimerString}</span>`;

    // 🏃 Parkour me kill/death wala panel aur emote bar nahi dikhega.
    dots.style.display = isParkourMap ? 'none' : 'flex';
    const _eb = document.getElementById('emote-bar');
    if (_eb) _eb.style.display = isParkourMap ? 'none' : 'flex';
    dots.innerHTML =
        `<div class="score-row"><span class="score-label"><span class="score-dot" style="background:#00ff66;"></span>KILLS</span><span class="score-value" style="color:#00ff66;">${myKills}</span></div>` +
        `<div class="score-row"><span class="score-label"><span class="score-dot" style="background:#ff4444;"></span>DEATHS</span><span class="score-value" style="color:#ff4444;">${myDeaths}</span></div>` +
        `<div class="score-row"><span class="score-label"><span class="score-dot" style="background:#ffcc00;"></span>K / D</span><span class="score-value" style="color:#ffcc00;">${kdRatio}</span></div>`;
}

function showGameNotification(message) {
    let notif = document.getElementById('game-notif');
    if (!notif) {
        notif = document.createElement('div');
        notif.id = 'game-notif';
        notif.style.position = 'absolute';
        notif.style.top = '80px';
        notif.style.left = '50%';
        notif.style.transform = 'translateX(-50%)';
        notif.style.background = 'rgba(0, 0, 0, 0.6)';
        notif.style.color = '#00ffcc';
        notif.style.padding = '8px 16px';
        notif.style.borderRadius = '5px';
        notif.style.fontFamily = 'monospace';
        notif.style.fontSize = '14px';
        notif.style.fontWeight = 'bold';
        notif.style.zIndex = '100';
        document.body.appendChild(notif);
    }
    notif.innerText = message;
    notif.style.opacity = '1';
    setTimeout(() => { notif.style.opacity = '0'; }, 3500);
}

// 🏁 MATCH END — rewards + results panel.
// Rewards (XP/coins/kills) match ke dauran sirf PENDING me jama hote hain.
// Match end par commit hote hain (save). Beech me match chhor diya
// (EXIT / disconnect / tab band) to pending zaya — kuch save nahi hota.
function commitMatchRewards() {
    if (matchRewardsCommitted) return; // ek dafa save — dobara nahi.
    matchRewardsCommitted = true;
    const xp = matchPendingXP, coins = matchPendingCoins, kills = matchKills;
    if (xp > 0) { try { awardXP(xp); } catch (e) {} }
    if (coins > 0) { try { awardCoins(coins); } catch (e) {} }
    if (kills > 0) { totalLifetimeKills += kills; try { saveXP(); } catch (e) {} }
    try { updateLevelDisplay(); } catch (e) {}
}
function discardMatchRewards() {
    // Beech me chhor diya — pending rewards + is match ke stats zaya.
    matchPendingXP = 0; matchPendingCoins = 0;
    matchKills = 0; matchDeaths = 0; matchShots = 0; matchHits = 0; killChain = 0; lastKillAt = 0;
    myMatchStats = null;
}
function matchAccuracy() {
    if (!matchShots || matchShots <= 0) return 0;
    return Math.round((matchHits / matchShots) * 100);
}
function ordinal(n) {
    n = Math.max(1, Math.round(n || 1));
    if (n === 1) return '1st';
    if (n === 2) return '2nd';
    if (n === 3) return '3rd';
    return n + 'th';
}
function matchKDR(kills, deaths) {
    kills = kills || 0; deaths = deaths || 0;
    return deaths === 0 ? Number(kills).toFixed(2) : (kills / deaths).toFixed(2);
}
// 🎉 GG ANIMATION — time khatam hote hi samne "GG" ek dum size me bada
// hota hua 4 second tak fade hoga, phir full screen match khatam panel.
let ggAnimTimer = null;
function showGGThenResults() {
    if (typeof document === 'undefined') { showMatchResults(matchResultsData); return; }
    if (isEditorMode) return;
    matchResultsOpen = true; // GG ke dauran bhi fire band.
    matchTimerString = '00:00'; // ⏱️ Time 00:00 par atka rahega.
    // 🚫 GG ke samne player ki movement band — keys + velocity saaf.
    moveForward = moveBackward = moveLeft = moveRight = false;
    try { velocity.set(0, 0, 0); velocity.y = 0; } catch (e) {}
    try { updateHUD(); } catch (e) {}
    if (isScoped) setScope(false);
    try { document.exitPointerLock(); } catch (e) {}
    try {
        let st = document.getElementById('gg-anim-style');
        if (!st) {
            st = document.createElement('style');
            st.id = 'gg-anim-style';
            st.textContent = '@keyframes ggGrowFade{0%{transform:scale(0.25);opacity:0}12%{opacity:1}70%{opacity:1}100%{transform:scale(2.4);opacity:0}}';
            document.head.appendChild(st);
        }
        let gg = document.getElementById('gg-anim');
        if (!gg) {
            gg = document.createElement('div');
            gg.id = 'gg-anim';
            gg.textContent = 'GG';
            document.body.appendChild(gg);
        }
        gg.style.cssText = 'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;font-family:monospace;font-size:22vw;font-weight:900;color:#ffd700;text-shadow:0 0 40px rgba(255,215,0,0.8),4px 4px 0 #000;z-index:99999;pointer-events:none;animation:none;';
        void gg.offsetWidth; // Animation restart.
        gg.style.animation = 'ggGrowFade 4s ease-out forwards';
    } catch (e) {}
    try { if (ggAnimTimer) clearTimeout(ggAnimTimer); } catch (e) {}
    ggAnimTimer = setTimeout(() => {
        ggAnimTimer = null;
        try { const gg = document.getElementById('gg-anim'); if (gg) gg.style.display = 'none'; } catch (e) {}
        showMatchResults(matchResultsData);
    }, 4000);
}
function showMatchResults(board) {
    if (typeof document === 'undefined') return;
    if (isEditorMode) return; // 🌌 Editor void me match results nahi.
    if (isScoped) setScope(false); // 🔭 Match khatam to scope band karo.
    matchResultsOpen = true;
    try { document.exitPointerLock(); } catch (e) {}
    // Blocker (Click to Start) results panel ke peeche na aaye.
    try { const b = document.getElementById('blocker'); if (b) b.style.display = 'none'; } catch (e) {}
    let overlay = document.getElementById('match-results-overlay');
    if (!overlay) {
        overlay = document.createElement('div');
        overlay.id = 'match-results-overlay';
        // 📊 FULL SCREEN accuracy panel — poori screen, sirf yehi panel.
        // CONTINUE / GO TO LOBBY ka option NAHI hai: 10s baad khud lobby,
        // ya EXIT dabao — score/rewards dono surat me save rahenge.
        overlay.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;background:linear-gradient(180deg,#0a1a4a,#050d28);z-index:100000;display:flex;align-items:stretch;justify-content:center;font-family:monospace;';
        overlay.innerHTML = `
            <div style="width:100%;height:100%;overflow-y:auto;padding:22px;color:#fff;box-sizing:border-box;display:flex;flex-direction:column;">
                <div style="text-align:center;font-size:30px;font-weight:900;color:#ffd700;">🏁 MATCH OVER!</div>
                <div id="match-results-rank" style="text-align:center;font-size:17px;color:#00ff88;margin-top:6px;"></div>
                <div style="display:grid;grid-template-columns:52px 1fr 110px 110px 80px 80px;gap:8px;align-items:center;margin-top:18px;padding:10px 12px;background:rgba(255,215,0,0.14);border:1px solid #ffd700;border-radius:8px;font-size:13px;font-weight:900;color:#ffd700;text-align:center;">
                    <div>#</div><div style="text-align:left;">PLAYER (Name • ID)</div><div>🎯 ACCURACY</div><div>⭐ SCORE</div><div>KILLS</div><div>DEATHS</div>
                </div>
                <div id="match-results-list" style="margin-top:4px;"></div>
                <div style="flex:1;"></div>
                <div id="match-results-countdown" style="text-align:center;font-size:15px;color:#aaa;margin-top:14px;"></div>
                <button id="match-results-exit" style="margin-top:12px;width:100%;padding:16px;font-size:17px;font-weight:900;background:#ff4444;color:#fff;border:none;border-radius:10px;cursor:pointer;">🚪 EXIT</button>
            </div>`;
        document.body.appendChild(overlay);
        const exitBtn = document.getElementById('match-results-exit');
        if (exitBtn) exitBtn.addEventListener('click', () => {
            // Time khatam ho chuka — EXIT par bhi score/rewards save
            // rahenge, kuch zaya nahi hoga.
            try { commitMatchRewards(); } catch (e) {}
            hideMatchResults();
            try { exitToLobby(); } catch (e) {}
        });
    }
    overlay.style.display = 'flex';
    renderMatchResults(board);
    // ⏳ 10s countdown — phir auto-lobby (CONTINUE/LOBBY dabao to ruk jaye).
    try { clearMatchResultsTimer(); } catch (e) {}
    matchResultsCountdown = 10;
    updateMatchResultsCountdown();
    matchResultsTimer = setInterval(() => {
        matchResultsCountdown--;
        if (matchResultsCountdown <= 0) {
            try { clearMatchResultsTimer(); } catch (e) {}
            try { commitMatchRewards(); } catch (e) {}
            try { hideMatchResults(); } catch (e) {}
            try { exitToLobby(); } catch (e) {}
            return;
        }
        updateMatchResultsCountdown();
    }, 1000);
}
function updateMatchResultsCountdown() {
    try {
        const el = document.getElementById('match-results-countdown');
        if (el) el.textContent = '⏳ ' + matchResultsCountdown + 's you will return to the lobby — your score is saved ✅';
    } catch (e) {}
}
function clearMatchResultsTimer() {
    try { if (matchResultsTimer) { clearInterval(matchResultsTimer); } matchResultsTimer = null; } catch (e) {}
}
function hideMatchResults() {
    try { clearMatchResultsTimer(); } catch (e) {}
    try { if (ggAnimTimer) { clearTimeout(ggAnimTimer); ggAnimTimer = null; } } catch (e) {}
    try { const gg = document.getElementById('gg-anim'); if (gg) gg.style.display = 'none'; } catch (e) {}
    matchResultsOpen = false;
    try { const o = document.getElementById('match-results-overlay'); if (o) o.style.display = 'none'; } catch (e) {}
}
function renderMatchResults(board) {
    if (typeof document === 'undefined') return;
    const listEl = document.getElementById('match-results-list');
    const rankEl = document.getElementById('match-results-rank');
    if (!listEl) return;
    const rows = Array.isArray(board) ? board : [];
    // Apni row dhoondo (socket id se; na mile to apne #ID se).
    const myId = (typeof socket !== 'undefined' && socket && socket.id) ? socket.id : '';
    let myRank = 0;
    rows.forEach((p, i) => { if ((p.socketId && p.socketId === myId) || (p.playerId && p.playerId === getMyPlayerId())) myRank = i + 1; });
    if (!myRank && myMatchStats) {
        // Server board abhi nahi aaya — apne stats se rank nahi pata, bas apni row dikhao.
    }
    if (rankEl) {
        rankEl.textContent = myRank > 0 ? `You finished ${ordinal(myRank)}! ${myRank === 1 ? '🎉' : ''}` : (myMatchStats ? 'Loading results...' : '');
    }
    if (!rows.length) {
        // Board abhi nahi aaya — sirf apne stats dikhao.
        if (myMatchStats) {
            const s = myMatchStats;
            const acc = (s.shots > 0) ? Math.round((s.hits / s.shots) * 100) : 0;
            listEl.innerHTML = matchResultsRowHtml({ name: myProfileName(), playerId: getMyPlayerId(), kills: s.kills, deaths: s.deaths, coins: s.coins, accuracy: acc, pfp: myProfilePfp() }, 0, true);
        } else {
            listEl.innerHTML = '<div style="color:#aaa;text-align:center;padding:14px;">Loading results...</div>';
        }
        return;
    }
    listEl.innerHTML = rows.map((p, i) => matchResultsRowHtml(p, i + 1, (p.socketId && p.socketId === myId) || (p.playerId && p.playerId === getMyPlayerId()))).join('');
}
function matchResultsRowHtml(p, rank, isMe) {
    const nm = String(p.name || 'Player');
    const pid = String(p.playerId || '??????');
    const kills = p.kills || 0, deaths = p.deaths || 0;
    const score = (typeof p.coins === 'number') ? p.coins : (kills * 100 + deaths * 10);
    const acc = (p.accuracy === null || typeof p.accuracy === 'undefined') ? '—' : (p.accuracy + '%');
    const pfp = String(p.pfp || '');
    const teamDot = p.team === 'blue' ? '🔵 ' : p.team === 'red' ? '🔴 ' : '';
    const img = pfp
        ? '<img src="' + escapeHtml(pfp) + '" style="width:34px;height:34px;border-radius:50%;object-fit:cover;flex-shrink:0;" alt="">'
        : '<div style="width:34px;height:34px;border-radius:50%;background:#334155;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:15px;flex-shrink:0;">' + escapeHtml(nm.charAt(0).toUpperCase()) + '</div>';
    const border = isMe ? '#ffd700' : '#333';
    const bg = isMe ? 'rgba(255,215,0,0.12)' : 'rgba(255,255,255,0.06)';
    return '<div style="display:grid;grid-template-columns:52px 1fr 110px 110px 80px 80px;gap:8px;align-items:center;background:' + bg + ';border:1px solid ' + border + ';border-radius:8px;padding:9px 12px;margin-top:6px;text-align:center;">'
        + '<div style="font-size:16px;font-weight:900;color:' + (rank === 1 ? '#ffd700' : rank === 2 ? '#c0c0c0' : rank === 3 ? '#cd7f32' : '#fff') + ';">' + ordinal(rank) + '</div>'
        + '<div style="display:flex;align-items:center;gap:9px;min-width:0;text-align:left;">' + img
        + '<div style="min-width:0;"><div style="font-size:14px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + teamDot + escapeHtml(nm) + (isMe ? ' <span style="color:#00ff88;">(YOU)</span>' : '') + '</div>'
        + '<div style="font-size:12px;color:#ffd700;">#' + escapeHtml(pid) + '</div></div></div>'
        + '<div style="font-size:15px;font-weight:900;color:#00ffcc;">🎯 ' + acc + '</div>'
        + '<div style="font-size:15px;font-weight:900;color:#ffd700;">⭐ ' + score + '</div>'
        + '<div style="font-size:15px;font-weight:900;color:#00ff66;">' + kills + '</div>'
        + '<div style="font-size:15px;font-weight:900;color:#ff4444;">' + deaths + '</div>'
        + '</div>';
}

function createNameTag(name) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = 'white';
    ctx.font = 'bold 28px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(name, 128, 32);

    const texture = new THREE.CanvasTexture(canvas);
    const spriteMaterial = new THREE.SpriteMaterial({ map: texture, transparent: true });
    const sprite = new THREE.Sprite(spriteMaterial);
    // Canvas 256x64 hai (4:1), is liye sprite ka scale bhi 4:1 rakha hai.
    // Bina scale ke sprite 1x1 square hota hai aur naam khinch kar
    // stretched dikhta hai — ye scale purane working version wala hai.
    sprite.scale.set(1.2, 0.3, 1);
    return sprite;
}

function showRespawnScreen(secondsLeft) {
    let respawnDiv = document.getElementById('respawn-screen');
    if (!respawnDiv) {
        respawnDiv = document.createElement('div');
        respawnDiv.id = 'respawn-screen';
        respawnDiv.style.position = 'absolute';
        respawnDiv.style.top = '50%';
        respawnDiv.style.left = '50%';
        respawnDiv.style.transform = 'translate(-50%, -50%)';
        respawnDiv.style.color = 'red';
        respawnDiv.style.fontFamily = 'monospace';
        respawnDiv.style.fontSize = '36px';
        respawnDiv.style.fontWeight = 'bold';
        respawnDiv.style.textShadow = '2px 2px black';
        respawnDiv.style.zIndex = '1000';
        respawnDiv.style.transition = 'opacity 0.5s ease';
        respawnDiv.style.opacity = '1';
        document.body.appendChild(respawnDiv);
    }

    if (secondsLeft <= 0) {
        hideRespawnScreen();
        return;
    }

    respawnDiv.innerText = `YOU DIED! Respawning in ${secondsLeft}s...`;
    setTimeout(() => { showRespawnScreen(secondsLeft - 1); }, 1000);
}

function hideRespawnScreen() {
    const respawnDiv = document.getElementById('respawn-screen');
    if (respawnDiv) {
        respawnDiv.style.opacity = '0';
        setTimeout(() => { respawnDiv.remove(); }, 500);
    }
    updateHUD();
}

function spawnBloodSplatter(pos) {
    if (!pos) return;
    const particleCount = 14;
    const geometry = new THREE.BoxGeometry(0.08, 0.08, 0.08);
    const material = new THREE.MeshBasicMaterial({ color: 0xff0000 });

    for (let i = 0; i < particleCount; i++) {
        const particle = new THREE.Mesh(geometry, material);
        particle.position.set(pos.x, pos.y, pos.z);
        const vel = new THREE.Vector3(
            (Math.random() - 0.5) * 5, 
            Math.random() * 4 + 1.5, 
            (Math.random() - 0.5) * 5
        );
        scene.add(particle);
        bloodParticles.push({ mesh: particle, velocity: vel, life: 0.5 });
    }
}

function spawnGhostShade(x, y, z, rotY) {
    const ghostGroup = new THREE.Group();
    const ghostMat = new THREE.MeshBasicMaterial({ color: 0x00ffcc, transparent: true, opacity: 0.5 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.75, 0.25), ghostMat);
    body.position.y = 1.125;
    ghostGroup.add(body);
    ghostGroup.position.set(x, y, z);
    ghostGroup.rotation.y = rotY;
    scene.add(ghostGroup);

    let fadeLife = 0.3;
    const fadeInterval = setInterval(() => {
        fadeLife -= 0.05;
        ghostMat.opacity = fadeLife;
        if (fadeLife <= 0) {
            clearInterval(fadeInterval);
            scene.remove(ghostGroup);
        }
    }, 30);
}

function createMap() {
    const arenaSize = 500;
    const floorGeo = new THREE.PlaneGeometry(arenaSize, arenaSize);
    const textureLoader = new THREE.TextureLoader();
    const groundTexture = textureLoader.load('ground-texture.png', (texture) => {
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;
        texture.repeat.set(50, 50);
        texture.magFilter = THREE.NearestFilter;
        texture.minFilter = THREE.NearestFilter;
    });

    // 🌿 Floor lobby ki grass jaisa — green tint (pehle grey 0x555555 tha).
    const floorMat = new THREE.MeshStandardMaterial({ map: groundTexture, color: 0x5a8a4a });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true; // 🌑 Zameen shadows leti hai (player/trees/crates).
    ensureWorldGroup().add(floor);

    const wallHeight = 10;
    const wallThickness = 2;
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x8b5a2b });

    const wallN = new THREE.Mesh(new THREE.BoxGeometry(arenaSize, wallHeight, wallThickness), wallMat);
    wallN.position.set(0, wallHeight / 2, -arenaSize / 2);
    wallN.castShadow = true; wallN.receiveShadow = true;
    ensureWorldGroup().add(wallN);
    const wallS = new THREE.Mesh(new THREE.BoxGeometry(arenaSize, wallHeight, wallThickness), wallMat);
    wallS.position.set(0, wallHeight / 2, arenaSize / 2);
    wallS.castShadow = true; wallS.receiveShadow = true;
    ensureWorldGroup().add(wallS);
    const wallE = new THREE.Mesh(new THREE.BoxGeometry(wallThickness, wallHeight, arenaSize), wallMat);
    wallE.position.set(arenaSize / 2, wallHeight / 2, 0);
    wallE.castShadow = true; wallE.receiveShadow = true;
    ensureWorldGroup().add(wallE);
    const wallW = new THREE.Mesh(new THREE.BoxGeometry(wallThickness, wallHeight, arenaSize), wallMat);
    wallW.position.set(-arenaSize / 2, wallHeight / 2, 0);
    wallW.castShadow = true; wallW.receiveShadow = true;
    ensureWorldGroup().add(wallW);

    const boxGeo = new THREE.BoxGeometry(2, 2, 2);
    const boxMat = new THREE.MeshStandardMaterial({ color: 0x8b5a2b });
    for (let i = 0; i < 40; i++) {
        const crate = new THREE.Mesh(boxGeo, boxMat);
        crate.position.set((Math.random() - 0.5) * (arenaSize - 40), 1, (Math.random() - 0.5) * (arenaSize - 40));
        crate.castShadow = true; crate.receiveShadow = true;
        ensureWorldGroup().add(crate);
    }
}

// 🔫 AR-9 — asli jaisi gun (texture wali tan + black). Boxes/cylinders
// se bani hai (koi 3D model file nahi), taake har jagah ek jaisi dikhe:
// first-person rifle, lobby gun, aur doosre players ki gun.
// Local space: forward = +Z (muzzle +Z par), origin gun ke centre par.
// Rang texture se liye hain: tan (FDE) + black + dark grey.
function buildAR9Gun() {
    const g = new THREE.Group();
    const tan = new THREE.MeshStandardMaterial({ color: 0xC9A06B, roughness: 0.6, metalness: 0.2 });
    const black = new THREE.MeshStandardMaterial({ color: 0x1C1C1C, roughness: 0.45, metalness: 0.4 });
    const darkGrey = new THREE.MeshStandardMaterial({ color: 0x333333, roughness: 0.5, metalness: 0.3 });
    const metal = new THREE.MeshStandardMaterial({ color: 0x555555, roughness: 0.35, metalness: 0.7 });
    const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        if (rx) m.rotation.x = rx;
        if (ry) m.rotation.y = ry;
        if (rz) m.rotation.z = rz;
        g.add(m);
        return m;
    };
    // Upper receiver (tan) + lower receiver (black)
    add(new THREE.BoxGeometry(0.09, 0.09, 0.26), tan, 0, 0.03, -0.05);
    add(new THREE.BoxGeometry(0.09, 0.07, 0.22), black, 0, -0.045, -0.05);
    // Handguard (tan) + top/side rails (black)
    add(new THREE.BoxGeometry(0.10, 0.08, 0.26), tan, 0, 0.03, 0.21);
    add(new THREE.BoxGeometry(0.10, 0.015, 0.26), black, 0, 0.077, 0.21);
    add(new THREE.BoxGeometry(0.006, 0.03, 0.20), black, 0.052, 0.03, 0.21);
    add(new THREE.BoxGeometry(0.006, 0.03, 0.20), black, -0.052, 0.03, 0.21);
    // Barrel (metal) + muzzle brake (black) — muzzle tip z +0.53
    add(new THREE.CylinderGeometry(0.018, 0.018, 0.14, 12), metal, 0, 0.03, 0.41, Math.PI / 2);
    add(new THREE.CylinderGeometry(0.028, 0.028, 0.06, 12), black, 0, 0.03, 0.50, Math.PI / 2);
    // Magazine (black, halki tilt) + stock + buttplate (black)
    add(new THREE.BoxGeometry(0.06, 0.18, 0.08), black, 0, -0.15, 0.02, 0.12);
    add(new THREE.BoxGeometry(0.08, 0.11, 0.18), black, 0, 0.01, -0.28);
    add(new THREE.BoxGeometry(0.085, 0.13, 0.025), darkGrey, 0, 0.01, -0.38);
    // Pistol grip (angled) + trigger + trigger guard (black)
    add(new THREE.BoxGeometry(0.06, 0.12, 0.07), black, 0, -0.12, -0.12, 0.35);
    add(new THREE.BoxGeometry(0.015, 0.04, 0.015), black, 0, -0.09, 0.0);
    add(new THREE.BoxGeometry(0.015, 0.015, 0.09), black, 0, -0.11, 0.0);
    // Front sight + rear sight + charging handle (black)
    add(new THREE.BoxGeometry(0.025, 0.045, 0.02), black, 0, 0.10, 0.30);
    add(new THREE.BoxGeometry(0.035, 0.035, 0.025), black, 0, 0.10, -0.12);
    add(new THREE.BoxGeometry(0.09, 0.015, 0.03), black, 0, 0.075, -0.14);
    // Ejection port (right side, dark inset)
    add(new THREE.BoxGeometry(0.004, 0.035, 0.07), darkGrey, 0.047, 0.03, 0.02);
    // Foregrip (black, handguard ke neeche)
    add(new THREE.BoxGeometry(0.05, 0.10, 0.06), black, 0, -0.07, 0.28, 0.15);
    return g;
}

// 🔭 VITA SNIPER (VITA-texture.webp) — texture khud ek UV atlas hai, kisi
// 3D model ke liye; model file ke baghair apply nahi hoti. Is liye VITA
// texture ke rangon + shape se primitives se banayi hai: desert tan/gold
// camo body + stock, grey-blue camo barrel + scope, kaale details, neeli
// scope lens. Lambi sniper — barrel + scope, bipod, bolt handle.
// Forward +Z (AR-9 jaisi), muzzle tip z +0.75.
function buildVitaSniper() {
    const g = new THREE.Group();
    const tan = new THREE.MeshStandardMaterial({ color: 0xC8954A, roughness: 0.6, metalness: 0.15 });
    const tanDark = new THREE.MeshStandardMaterial({ color: 0xA67A35, roughness: 0.65, metalness: 0.15 });
    const greyBlue = new THREE.MeshStandardMaterial({ color: 0x8A9BAE, roughness: 0.5, metalness: 0.4 });
    const greyBlueDark = new THREE.MeshStandardMaterial({ color: 0x6B7D90, roughness: 0.55, metalness: 0.4 });
    const black = new THREE.MeshStandardMaterial({ color: 0x1C1C1C, roughness: 0.45, metalness: 0.4 });
    const metal = new THREE.MeshStandardMaterial({ color: 0x555555, roughness: 0.35, metalness: 0.7 });
    const lensBlue = new THREE.MeshStandardMaterial({ color: 0x1A3A5C, roughness: 0.1, metalness: 0.9 });
    const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        if (rx) m.rotation.x = rx;
        if (ry) m.rotation.y = ry;
        if (rz) m.rotation.z = rz;
        g.add(m);
        return m;
    };
    // Receiver (tan) + stock (tan, cheek rest ke saath)
    add(new THREE.BoxGeometry(0.09, 0.10, 0.30), tan, 0, 0.02, -0.08);
    add(new THREE.BoxGeometry(0.08, 0.12, 0.22), tan, 0, 0.0, -0.32);
    add(new THREE.BoxGeometry(0.085, 0.05, 0.20), tanDark, 0, 0.08, -0.30); // cheek rest
    add(new THREE.BoxGeometry(0.085, 0.13, 0.03), black, 0, 0.0, -0.44); // buttplate
    // Long barrel (grey-blue) + muzzle brake (black) — muzzle tip z +0.75
    add(new THREE.CylinderGeometry(0.022, 0.022, 0.42, 12), greyBlue, 0, 0.03, 0.35, Math.PI / 2);
    add(new THREE.CylinderGeometry(0.032, 0.032, 0.07, 12), black, 0, 0.03, 0.58, Math.PI / 2);
    add(new THREE.CylinderGeometry(0.026, 0.026, 0.05, 12), greyBlueDark, 0, 0.03, 0.63, Math.PI / 2);
    // Handguard (grey-blue) + top rail (black)
    add(new THREE.BoxGeometry(0.09, 0.08, 0.24), greyBlue, 0, 0.03, 0.18);
    add(new THREE.BoxGeometry(0.09, 0.015, 0.24), black, 0, 0.077, 0.18);
    // Scope (grey-blue tube) + mounts (black) + blue lens (front)
    add(new THREE.CylinderGeometry(0.035, 0.035, 0.22, 12), greyBlue, 0, 0.13, -0.02, Math.PI / 2);
    add(new THREE.CylinderGeometry(0.04, 0.04, 0.03, 12), black, 0, 0.13, 0.10, Math.PI / 2);
    add(new THREE.CylinderGeometry(0.028, 0.028, 0.01, 12), lensBlue, 0, 0.13, 0.115, Math.PI / 2);
    add(new THREE.BoxGeometry(0.03, 0.05, 0.03), black, 0, 0.10, -0.08);
    add(new THREE.BoxGeometry(0.03, 0.05, 0.03), black, 0, 0.10, 0.04);
    // Magazine (tan, extended) + pistol grip (black, angled)
    add(new THREE.BoxGeometry(0.06, 0.20, 0.09), tanDark, 0, -0.16, -0.02, 0.08);
    add(new THREE.BoxGeometry(0.06, 0.12, 0.07), black, 0, -0.12, -0.16, 0.35);
    // Trigger + trigger guard (black)
    add(new THREE.BoxGeometry(0.015, 0.04, 0.015), black, 0, -0.09, -0.06);
    add(new THREE.BoxGeometry(0.015, 0.015, 0.09), black, 0, -0.11, -0.06);
    // Bolt handle (metal, right side) + bolt (metal)
    add(new THREE.CylinderGeometry(0.012, 0.012, 0.08, 8), metal, 0.055, 0.03, -0.10, 0, 0, Math.PI / 2);
    add(new THREE.SphereGeometry(0.018, 10, 8), black, 0.095, 0.03, -0.10);
    // Bipod (grey-blue, front neeche — folded legs)
    add(new THREE.BoxGeometry(0.02, 0.16, 0.02), greyBlueDark, 0.05, -0.10, 0.30, 0.25);
    add(new THREE.BoxGeometry(0.02, 0.16, 0.02), greyBlueDark, -0.05, -0.10, 0.30, -0.25);
    add(new THREE.BoxGeometry(0.12, 0.02, 0.03), black, 0, -0.03, 0.30);
    return g;
}

// 🔫 REVOLVER — classic 6-shot revolver, gunmetal + kaala grip.
// Cylinder (chambers ke saath), lambi barrel, hammer, trigger.
// Forward +Z (AR-9 jaisi), muzzle tip z +0.45.
function buildRevolver() {
    const g = new THREE.Group();
    const gunmetal = new THREE.MeshStandardMaterial({ color: 0x3A3A3A, roughness: 0.35, metalness: 0.75 });
    const darkSteel = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.4, metalness: 0.6 });
    const metal = new THREE.MeshStandardMaterial({ color: 0x666666, roughness: 0.3, metalness: 0.8 });
    const gripWood = new THREE.MeshStandardMaterial({ color: 0x5C3A21, roughness: 0.7, metalness: 0.1 });
    const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        if (rx) m.rotation.x = rx;
        if (ry) m.rotation.y = ry;
        if (rz) m.rotation.z = rz;
        g.add(m);
        return m;
    };
    // Frame (gunmetal) + top strap
    add(new THREE.BoxGeometry(0.07, 0.08, 0.22), gunmetal, 0, 0.02, 0.02);
    add(new THREE.BoxGeometry(0.05, 0.015, 0.20), darkSteel, 0, 0.065, 0.02);
    // Cylinder (6 chambers — dark holes front par)
    add(new THREE.CylinderGeometry(0.045, 0.045, 0.12, 16), gunmetal, 0, 0.02, 0.06, Math.PI / 2);
    for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        add(new THREE.CylinderGeometry(0.008, 0.008, 0.125, 6), darkSteel, Math.cos(a) * 0.028, 0.02 + Math.sin(a) * 0.028, 0.06, Math.PI / 2);
    }
    // Barrel (gunmetal) + front sight (metal)
    add(new THREE.CylinderGeometry(0.02, 0.02, 0.20, 12), gunmetal, 0, 0.03, 0.22, Math.PI / 2);
    add(new THREE.BoxGeometry(0.01, 0.03, 0.015), metal, 0, 0.06, 0.30);
    // Grip (wood, angled) + hammer (metal) + trigger (metal)
    add(new THREE.BoxGeometry(0.06, 0.14, 0.07), gripWood, 0, -0.10, -0.10, 0.35);
    add(new THREE.BoxGeometry(0.015, 0.05, 0.02), metal, 0, 0.08, -0.08, -0.5);
    add(new THREE.BoxGeometry(0.012, 0.035, 0.012), metal, 0, -0.06, -0.05);
    add(new THREE.BoxGeometry(0.012, 0.012, 0.07), metal, 0, -0.08, -0.05);
    return g;
}

function createGun() {
    const gunGroup = new THREE.Group();
    // 🔫 AR-9 (tan + black) — first-person rifle. AR-9 forward +Z par
    // banti hai, is liye Y 180° ghumao taake muzzle camera se aage (-Z) jaye.
    const ar9 = buildAR9Gun();
    ar9.position.set(0.25, -0.25, -0.5);
    ar9.rotation.y = Math.PI;
    // 🔫 Size lobby gun wali (lobbyGunScale) — game me bhi wahi size.
    ar9.scale.set(lobbyGunScale, lobbyGunScale, lobbyGunScale);
    firstPersonAR9 = ar9;
    gunGroup.add(ar9);
    // 🔭 VITA SNIPER — slot 1 ki doosri gun. AR-9 jaisi position/rotation
    // (muzzle -Z). Sirf tab dikhti hai jab equippedGun1 === 'vita'.
    const vita = buildVitaSniper();
    vita.position.set(0.25, -0.25, -0.5);
    vita.rotation.y = Math.PI;
    vita.scale.set(lobbyGunScale, lobbyGunScale, lobbyGunScale);
    firstPersonVita = vita;
    gunGroup.add(vita);

    // Muzzle flash — naye muzzle (z ≈ -1.03) par. Neon hata diya,
    // flash ab orange hai (asli muzzle flash jaisa). VITA lambi hai,
    // is liye uska flash z -1.18 par (applyEquippedGuns set karta hai).
    muzzleFlash = new THREE.Mesh(new THREE.SphereGeometry(0.06), new THREE.MeshBasicMaterial({ color: 0xffaa00 }));
    muzzleFlash.position.set(0.25, -0.22, -1.05);
    muzzleFlash.visible = false;
    gunGroup.add(muzzleFlash);

    // 🌑 Gun ka shadow (haath wali gun zameen par shadow daalti hai).
    gunGroup.traverse((child) => { if (child.isMesh && child.visible) child.castShadow = true; });

    gun = gunGroup;
    camera.add(gun);
    scene.add(camera);
}

// 🔫 Pistol (Glock type) — slot 2. Chhoti gun, camera ke saath.
function createPistol() {
    const g = new THREE.Group();
    // Pistol ke parts ek sub-group me (taake revolver se switch kar saken).
    const pistolParts = new THREE.Group();
    const dark = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.35 });
    const slide = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.34), dark);
    slide.position.set(0.22, -0.22, -0.45);
    pistolParts.add(slide);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.2, 0.1), new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.5 }));
    grip.position.set(0.22, -0.34, -0.32);
    grip.rotation.x = 0.25;
    pistolParts.add(grip);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.12), new THREE.MeshStandardMaterial({ color: 0x111111 }));
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0.22, -0.2, -0.65);
    pistolParts.add(barrel);
    g.add(pistolParts);
    firstPersonPistolParts = pistolParts;
    // 🔫 REVOLVER — slot 2 ki doosri gun. Pistol jaisi position (muzzle
    // -Z). Sirf tab dikhti hai jab equippedGun2 === 'revolver'.
    const revolver = buildRevolver();
    revolver.position.set(0.22, -0.22, -0.45);
    revolver.rotation.y = Math.PI;
    firstPersonRevolver = revolver;
    g.add(revolver);
    pistolMuzzleFlash = new THREE.Mesh(new THREE.SphereGeometry(0.05), new THREE.MeshBasicMaterial({ color: 0x00d2ff }));
    pistolMuzzleFlash.position.set(0.22, -0.2, -0.72);
    pistolMuzzleFlash.visible = false;
    g.add(pistolMuzzleFlash);
    // 🌑 Pistol ka shadow.
    g.traverse((child) => { if (child.isMesh && child.visible) child.castShadow = true; });
    pistol = g;
    pistol.visible = false;
    camera.add(pistol);
    scene.add(camera);
}

// 🔪 Knife — slot 3. Screenshot wali combat knife style: kaala handle,
// guard, chaandi (silver) blade jis ki peeth par serration (daant) hain,
// aur blade tirchha (diagonal) pakda hua — jaise photo me hai.
function createKnife() {
    const g = new THREE.Group();
    // 🔪 BAYONET (Bayonet-texture.webp) — texture khud ek UV atlas hai, kisi
    // 3D model ke liye; model file ke baghair apply nahi hoti. Is liye
    // bayonet texture ke rangon + shape se primitives se banayi hai:
    // halki steel-blue lambi blade, clip-point nok, peeth par serrations,
    // fuller groove, kaala segmented grip, guard + muzzle ring, gol pommel.
    const bladeSteel = new THREE.MeshStandardMaterial({ color: 0xb9c9de, roughness: 0.15, metalness: 0.8 });
    const edgeSteel = new THREE.MeshStandardMaterial({ color: 0xe8eef5, roughness: 0.1, metalness: 0.85 });
    const darkSteel = new THREE.MeshStandardMaterial({ color: 0x4a4a4a, roughness: 0.25, metalness: 0.7 });
    const fullerMat = new THREE.MeshStandardMaterial({ color: 0x6a7480, roughness: 0.3, metalness: 0.7 });
    const gripMat = new THREE.MeshStandardMaterial({ color: 0x161616, roughness: 0.75 });
    const gripPanelMat = new THREE.MeshStandardMaterial({ color: 0x2e2e2e, roughness: 0.6 });
    const pommelMat = new THREE.MeshStandardMaterial({ color: 0x0d0d0d, roughness: 0.5 });
    // Handle (kaala grip)
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.06, 0.22), gripMat);
    handle.position.set(0, 0, 0);
    g.add(handle);
    // Grip segments — texture wale square panels (har side 3).
    for (let s = 0; s < 3; s++) {
        for (const sx of [-1, 1]) {
            const seg = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.05, 0.05), gripPanelMat);
            seg.position.set(sx * 0.0295, 0, -0.07 + s * 0.07);
            g.add(seg);
        }
    }
    // Pommel (gol cap — texture ke round pommel jaisa)
    const pommel = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.03, 20), pommelMat);
    pommel.rotation.x = Math.PI / 2;
    pommel.position.set(0, 0, 0.125);
    g.add(pommel);
    // Guard (crossguard — handle aur blade ke beech)
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.025, 0.04), new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.4 }));
    guard.position.set(0, 0, -0.12);
    g.add(guard);
    // Muzzle ring (bayonet ki pehchan — guard ke aage gol ring)
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.008, 8, 24), darkSteel);
    ring.position.set(0, 0.01, -0.145);
    g.add(ring);
    // Blade (lambi, chaudi — bayonet combat knife se lambi hoti hai)
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.014, 0.5), bladeSteel);
    blade.position.set(0, 0.01, -0.39);
    g.add(blade);
    // Fuller (blade ke beech wali groove line)
    const fuller = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.004, 0.4), fullerMat);
    fuller.position.set(0, 0.018, -0.39);
    g.add(fuller);
    // Cutting edge (chamkeeli dhaar, neeche wali edge)
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.006, 0.5), edgeSteel);
    edge.position.set(0, 0.004, -0.39);
    g.add(edge);
    // Serration — blade ki peeth (upar wali edge) par 7 daant (blade lambi
    // hai, is liye purani 5 ki jagah 7).
    for (let i = 0; i < 7; i++) {
        const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.02, 0.024), darkSteel);
        tooth.position.set(0, 0.024, -0.2 - i * 0.04);
        g.add(tooth);
    }
    // Clip-point tip (nok — peeth jhuk kar dhaar se milti hai)
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.014, 0.16), bladeSteel);
    tip.position.set(0, 0.016, -0.69);
    tip.rotation.x = -0.38;
    g.add(tip);
    // Diagonal hold — jaise pehle tha (blade upar-right ki taraf).
    g.position.set(0.18, -0.3, -0.55);
    g.rotation.set(KNIFE_BASE_ROT.x, 0, KNIFE_BASE_ROT.z);
    // 🌑 Knife ka shadow.
    g.traverse((child) => { if (child.isMesh && child.visible) child.castShadow = true; });
    knife = g;
    knife.visible = false;
    camera.add(knife);
    scene.add(camera);
}

// 🔫 Weapon switch — 1 = Rifle, 2 = Pistol, 3 = Knife.
function switchWeapon(n) {
    if (!gameStarted || isDeadLocal) return;
    if (isParkourMap && n !== 3) return; // 🏃 Parkour me sirf knife.
    if (myEmote) stopEmote(); // 😂 Weapon badla to emote band.
    if (n === currentWeapon) return;
    if (n < 1 || n > 3) return;
    if (isScoped) setScope(false); // 🔭 Weapon badla to scope pehle band karo.
    stopAutoShotSounds(); // 🔫 Weapon badla to AR-9 ki awaz band (daba hua button bhi).
    currentWeapon = n;
    // 💪 Pushups me gun nahi dikhti (chahe weapon switch karo).
    if (gun) gun.visible = (n === 1) && !isDoingPushups;
    if (pistol) pistol.visible = (n === 2) && !isDoingPushups;
    if (knife) { knife.visible = (n === 3) && !isDoingPushups; knife.rotation.set(KNIFE_BASE_ROT.x, 0, KNIFE_BASE_ROT.z); }
    knifeSwing = 0;
    updateWeaponBar();
    updateHUD();
}

// 🎒 Weapon slot bar — bottom center, 3 boxes (1/2/3), active highlight.
function createWeaponBar() {
    if (weaponBarBuilt) return;
    if (typeof document === 'undefined') return;
    if (document.getElementById('weapon-bar')) { weaponBarBuilt = true; return; }
    const bar = document.createElement('div');
    bar.id = 'weapon-bar';
    bar.innerHTML =
        `<div class="weapon-slot" data-slot="1"><span class="weapon-num">1</span><span class="weapon-name">RIFLE</span></div>` +
        `<div class="weapon-slot" data-slot="2"><span class="weapon-num">2</span><span class="weapon-name">PISTOL</span></div>` +
        `<div class="weapon-slot" data-slot="3"><span class="weapon-num">3</span><span class="weapon-name">KNIFE</span></div>`;
    document.body.appendChild(bar);
    weaponBarBuilt = true;
    updateWeaponBar();
}
function updateWeaponBar() {
    const bar = document.getElementById('weapon-bar');
    if (!bar) return;
    // 🎒 Slot names equipped guns se — VITA equip ho to slot 1 'VITA'
    // dikhaye (AR-9 ki jagah), revolver ho to slot 2 'REVOLVER'.
    const names = { 1: (equippedGun1 === 'vita' ? 'VITA' : 'AR-9'), 2: (equippedGun2 === 'revolver' ? 'REVOLVER' : 'PISTOL'), 3: 'KNIFE' };
    bar.querySelectorAll('.weapon-slot').forEach((slot) => {
        const n = parseInt(slot.getAttribute('data-slot'), 10);
        if (n === currentWeapon) slot.classList.add('active');
        else slot.classList.remove('active');
        const nameEl = slot.querySelector('.weapon-name');
        if (nameEl && names[n]) nameEl.textContent = names[n];
        try { slot.style.opacity = (isParkourMap && n !== 3) ? '0.35' : '1'; } catch (e) {}
    });
}
function injectWeaponBarStyles() {
    if (weaponBarStylesInjected) return;
    if (typeof document === 'undefined') return;
    if (document.getElementById('pointerx-weapon-style')) { weaponBarStylesInjected = true; return; }
    const st = document.createElement('style');
    st.id = 'pointerx-weapon-style';
    st.textContent = `
#weapon-bar{position:absolute;bottom:18px;left:50%;transform:translateX(-50%);display:flex;gap:8px;z-index:100;pointer-events:none;font-family:monospace;}
#weapon-bar .weapon-slot{position:relative;width:86px;height:52px;background:linear-gradient(180deg,rgba(8,12,26,0.88),rgba(8,12,26,0.72));border:2px solid rgba(255,255,255,0.25);border-radius:8px;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 14px rgba(0,0,0,0.5);}
#weapon-bar .weapon-slot.active{border-color:#ffcc00;background:linear-gradient(180deg,rgba(60,48,8,0.92),rgba(30,24,4,0.85));box-shadow:0 0 14px rgba(255,204,0,0.45);}
#weapon-bar .weapon-num{position:absolute;top:3px;left:6px;font-size:11px;font-weight:bold;color:rgba(255,255,255,0.75);}
#weapon-bar .weapon-slot.active .weapon-num{color:#ffcc00;}
#weapon-bar .weapon-name{font-size:13px;font-weight:bold;letter-spacing:1px;color:#fff;text-shadow:1px 1px 2px #000;}
`;
    document.head.appendChild(st);
    weaponBarStylesInjected = true;
}

function createSteveHeadMaterials() {
    const hairColor = '#3b2416';
    const skinColor = '#c68642';
    const eyeWhite = '#ffffff';
    const eyeBlue = '#3b3b9b';
    const mouthColor = '#4a2511';

    function makeFaceCanvas(drawFn) {
        const canvas = document.createElement('canvas');
        canvas.width = 64;
        canvas.height = 64;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = hairColor;
        ctx.fillRect(0, 0, 64, 64);
        drawFn(ctx);
        const texture = new THREE.CanvasTexture(canvas);
        texture.magFilter = THREE.NearestFilter;
        texture.minFilter = THREE.NearestFilter;
        return new THREE.MeshStandardMaterial({ map: texture, transparent: true });
    }

    const matRight = makeFaceCanvas((ctx) => {
        ctx.fillStyle = skinColor; ctx.fillRect(0, 24, 64, 40);
        ctx.fillStyle = hairColor; ctx.fillRect(0, 0, 64, 24);
    });
    const matLeft = makeFaceCanvas((ctx) => {
        ctx.fillStyle = skinColor; ctx.fillRect(0, 24, 64, 40);
        ctx.fillStyle = hairColor; ctx.fillRect(0, 0, 64, 24);
    });
    const matTop = makeFaceCanvas((ctx) => { ctx.fillStyle = hairColor; ctx.fillRect(0, 0, 64, 64); });
    const matBottom = makeFaceCanvas((ctx) => { ctx.fillStyle = '#ad6f32'; ctx.fillRect(0, 0, 64, 64); });
    const matFront = makeFaceCanvas((ctx) => {
        ctx.fillStyle = skinColor; ctx.fillRect(0, 24, 64, 40);
        ctx.fillStyle = hairColor; ctx.fillRect(0, 0, 64, 24);
        ctx.fillStyle = eyeWhite; ctx.fillRect(8, 32, 16, 8); ctx.fillRect(40, 32, 16, 8);
        ctx.fillStyle = eyeBlue; ctx.fillRect(16, 32, 8, 8); ctx.fillRect(40, 32, 8, 8);
        ctx.fillStyle = mouthColor; ctx.fillRect(24, 44, 16, 12);
    });
    const matBack = makeFaceCanvas((ctx) => {
        ctx.fillStyle = hairColor; ctx.fillRect(0, 0, 64, 64);
        ctx.fillStyle = skinColor; ctx.fillRect(16, 48, 32, 16);
    });

    return [matRight, matLeft, matTop, matBottom, matFront, matBack];
}

function createSteveCharacter(playerId, applyCustoms = true) {
    const steveGroup = new THREE.Group();
    const shirtMat = new THREE.MeshStandardMaterial({ color: 0x00a8b5, transparent: true });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x3b449b, transparent: true });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xc68642, transparent: true });

    // 🌟 Legs with Knee Joints, bilkul elbow wali structure:
    // hip group (y 0.75) -> thigh (0.375) -> knee group (thigh ke neeche)
    // -> shin (0.375, knee se neeche wala hissa). Total height pehle
    // jaisi 0.75 hi hai, pair zameen par hi rehte hain.
    const leftLeg = new THREE.Group();
    leftLeg.position.set(-0.125, 0.75, 0);
    const leftThigh = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.375, 0.25), pantsMat);
    leftThigh.position.set(0, -0.187, 0);
    leftThigh.userData = { id: playerId, bodyPart: 'leg' };
    leftLeg.add(leftThigh);
    const leftKneeMesh = new THREE.Group();
    leftKneeMesh.position.set(0, -0.375, 0);
    const leftShin = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.375, 0.25), pantsMat);
    leftShin.position.set(0, -0.187, 0);
    leftShin.userData = { id: playerId, bodyPart: 'leg' };
    leftKneeMesh.add(leftShin);
    leftLeg.add(leftKneeMesh);
    steveGroup.add(leftLeg);

    const rightLeg = new THREE.Group();
    rightLeg.position.set(0.125, 0.75, 0);
    const rightThigh = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.375, 0.25), pantsMat);
    rightThigh.position.set(0, -0.187, 0);
    rightThigh.userData = { id: playerId, bodyPart: 'leg' };
    rightLeg.add(rightThigh);
    const rightKneeMesh = new THREE.Group();
    rightKneeMesh.position.set(0, -0.375, 0);
    const rightShin = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.375, 0.25), pantsMat);
    rightShin.position.set(0, -0.187, 0);
    rightShin.userData = { id: playerId, bodyPart: 'leg' };
    rightKneeMesh.add(rightShin);
    rightLeg.add(rightKneeMesh);
    steveGroup.add(rightLeg);

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.75, 0.25), shirtMat);
    body.position.y = 1.125;
    body.userData = { id: playerId, bodyPart: 'body' };
    steveGroup.add(body);

    // 🌟 Arms with Elbow Sub-groups/Meshes
    const leftArmGroup = new THREE.Group();
    leftArmGroup.position.set(-0.375, 1.4, 0);
    const leftArmUpper = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.375, 0.25), skinMat);
    leftArmUpper.position.set(0, -0.187, 0);
    leftArmGroup.add(leftArmUpper);
    
    const leftElbowMesh = new THREE.Group();
    leftElbowMesh.position.set(0, -0.375, 0);
    const leftArmLower = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.375, 0.25), skinMat);
    leftArmLower.position.set(0, -0.187, 0);
    leftArmLower.userData = { id: playerId, bodyPart: 'hand' };
    leftElbowMesh.add(leftArmLower);
    leftArmGroup.add(leftElbowMesh);
    steveGroup.add(leftArmGroup);

    const rightArmGroup = new THREE.Group();
    rightArmGroup.position.set(0.375, 1.4, 0);
    const rightArmUpper = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.375, 0.25), skinMat);
    rightArmUpper.position.set(0, -0.187, 0);
    rightArmGroup.add(rightArmUpper);

    const rightElbowMesh = new THREE.Group();
    rightElbowMesh.position.set(0, -0.375, 0);
    const rightArmLower = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.375, 0.25), skinMat);
    rightArmLower.position.set(0, -0.187, 0);
    rightArmLower.userData = { id: playerId, bodyPart: 'hand' };
    rightElbowMesh.add(rightArmLower);
    rightArmGroup.add(rightElbowMesh);
    steveGroup.add(rightArmGroup);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), createSteveHeadMaterials());
    head.position.y = 1.75;
    head.userData = { id: playerId, bodyPart: 'head' };
    steveGroup.add(head);

    if (applyCustoms && typeof lobbyCustomParts !== 'undefined') {
        const mapping = { head, body, leftArm: leftArmGroup, rightArm: rightArmGroup, leftLeg, rightLeg, leftElbow: leftElbowMesh, rightElbow: rightElbowMesh, leftKnee: leftKneeMesh, rightKnee: rightKneeMesh };
        partNames.forEach(name => {
            const part = mapping[name];
            const cfg = lobbyCustomParts[name];
            if (part && cfg) {
                if (name !== 'leftElbow' && name !== 'rightElbow' && name !== 'leftKnee' && name !== 'rightKnee') {
                    // Head 0.5 cube — group ki Y scale (0.9) se compensate karo.
                    if (name === 'head') part.scale.set(cfg.scale, cfg.scale / PLAYER_HEIGHT_RATIO, cfg.scale);
                    else part.scale.set(cfg.scale, cfg.scale, cfg.scale);
                    part.rotation.set(cfg.rotX, cfg.rotY, cfg.rotZ);
                    if (name === 'head') part.position.set(0, 1.75 + cfg.posY, cfg.posZ);
                    else if (name === 'body') part.position.set(0, 1.125 + cfg.posY, cfg.posZ);
                    else if (name === 'leftArm') part.position.set(-0.375 + cfg.posX, 1.4 + cfg.posY, cfg.posZ);
                    else if (name === 'rightArm') part.position.set(0.375 + cfg.posX, 1.4 + cfg.posY, cfg.posZ);
                    else if (name === 'leftLeg') part.position.set(-0.125 + cfg.posX, 0.75 + cfg.posY, cfg.posZ);
                    else if (name === 'rightLeg') part.position.set(0.125 + cfg.posX, 0.75 + cfg.posY, cfg.posZ);
                } else {
                    part.rotation.set(cfg.rotX, cfg.rotY, cfg.rotZ);
                }
            }
        });
    }

    const out = { group: steveGroup, leftLeg, rightLeg, leftArmGroup, rightArmGroup, leftElbowMesh, rightElbowMesh, leftKneeMesh, rightKneeMesh, body, head, leftThigh, rightThigh, leftShin, rightShin, leftArmUpper, rightArmUpper, leftArmLower, rightArmLower };
    // 🎩 OUTER LAYER — base mesh ke child ke tor par thoda bara box, taake
    // overlay base ke upar dikhe aur saare transforms (scale/rot/pos) inherit
    // kare. Raycast band hai (click/shot base mesh par lage, outer par nahi).
    const outerMat = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0 });
    function makeOuter(parent, w, h, d) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), outerMat.clone());
        m.visible = false;
        m.raycast = function () {};
        parent.add(m);
        return m;
    }
    out.headOuter = makeOuter(head, 0.56, 0.56, 0.56);
    out.bodyOuter = makeOuter(body, 0.56, 0.81, 0.31);
    out.leftArmUpperOuter = makeOuter(leftArmUpper, 0.31, 0.435, 0.31);
    out.leftArmLowerOuter = makeOuter(leftArmLower, 0.31, 0.435, 0.31);
    out.rightArmUpperOuter = makeOuter(rightArmUpper, 0.31, 0.435, 0.31);
    out.rightArmLowerOuter = makeOuter(rightArmLower, 0.31, 0.435, 0.31);
    out.leftThighOuter = makeOuter(leftThigh, 0.31, 0.435, 0.31);
    out.leftShinOuter = makeOuter(leftShin, 0.31, 0.435, 0.31);
    out.rightThighOuter = makeOuter(rightThigh, 0.31, 0.435, 0.31);
    out.rightShinOuter = makeOuter(rightShin, 0.31, 0.435, 0.31);
    if (currentSkin) { try { applySkinToCharacter(out, currentSkin); } catch (e) {} }
    return out;
}


// 🤖 BOTS — game me 5 bots (sirf app.js, server change nahi).
// PLAY dabate hi spawn hote hain, waypoint ki taraf chalte hain,
// player ko gun se marte hain (tracer + awaz + HP kam), marne par
// 3s me dobara spawn hote hain — is liye hamesha zinda rehte hain.
// Doosre (real) players ko bots NAHI dikhte — ye sirf tumhari
// screen par hain (local bots). Bot kill = real kill jaisa
// (+100 coins, +15 XP, kill chain, points popup).
const BOT_COUNT = 5;
const BOT_NAMES = ['BOT Ali', 'BOT Sara', 'BOT Omar', 'BOT Zara', 'BOT Max'];
const BOT_HEALTH = 100;
const BOT_DAMAGE = 10; // Ek hit = 10 HP (10 hits = death, fair).
const BOT_SPEED = 4.5; // Chalne ki speed (player 8.0 se slow).
const BOT_SHOOT_RANGE = 45; // Is se door ho to bot goli nahi chalata.
const BOT_FIRE_MIN_MS = 1300; // Ek bot kitni jaldi dobara fire kare.
const BOT_FIRE_MAX_MS = 2200;
const BOT_RESPAWN_MS = 3000; // Marne ke 3s baad dobara zinda.
let bots = {}; // id -> { id, name, health, alive, respawnAt, nextShotAt, tx, tz }
function isBotId(id) { return typeof id === 'string' && id.indexOf('bot_') === 0; }
// Bot spawn — player se 10-26m door, random direction (arena ±230).
function botSpawnPos() {
    const cx = (typeof camera !== 'undefined' && camera) ? camera.position.x : 0;
    const cz = (typeof camera !== 'undefined' && camera) ? camera.position.z : 0;
    const a = Math.random() * Math.PI * 2;
    const d = 10 + Math.random() * 16;
    return { x: Math.max(-230, Math.min(230, cx + Math.cos(a) * d)), z: Math.max(-230, Math.min(230, cz + Math.sin(a) * d)), y: 1.62 };
}
// Bot ki agli manzil — apni jagah se 5-20m door, random direction.
function botNewWaypoint(bot) {
    const p = otherPlayers[bot.id];
    const bx = p ? p.mesh.position.x : 0;
    const bz = p ? p.mesh.position.z : 0;
    const a = Math.random() * Math.PI * 2;
    // 🤖 Placed bot (custom map) — apne ghar ke paas hi ghoome (6m),
    // taake parkour map se bahar na bhaage.
    if (bot.homeX !== undefined && bot.homeZ !== undefined) {
        const d = 2 + Math.random() * 4;
        bot.tx = bot.homeX + Math.cos(a) * d;
        bot.tz = bot.homeZ + Math.sin(a) * d;
        return;
    }
    const d = 5 + Math.random() * 15;
    bot.tx = Math.max(-230, Math.min(230, bx + Math.cos(a) * d));
    bot.tz = Math.max(-230, Math.min(230, bz + Math.sin(a) * d));
}
// 🤖 Bots spawn karo — createOtherPlayerMesh reuse (skin/gun/nameTag/
// walk animation sab real player jaisa; targets[] me bhi aa jate hain,
// is liye tumhari goli unhe lagti hai).
function spawnBots() {
    if (typeof scene === 'undefined' || !scene) return;
    if (!gameStarted) return;
    // 🤖 Custom map — sirf editor me place kiye gaye bots (type 'bot').
    // Koi bot place nahi kiya to custom map par koi bot nahi (parkour
    // me random bots pareshan karte hain). WorldX par hamesha 5 bots.
    if (isCustomMapGame) {
        let spots = (typeof customMapBotSpawns !== 'undefined' && customMapBotSpawns) ? customMapBotSpawns.slice() : [];
        // 🔵🔴 Team squares hon aur placed bot na ho to bots dono team ke
        // squares par spawn honge (aadhe blue, aadhe red).
        if (!spots.length && (customMapBlueSpawns.length || customMapRedSpawns.length)) {
            for (let i = 0; i < BOT_COUNT; i++) {
                const list = (i % 2 === 0)
                    ? (customMapBlueSpawns.length ? customMapBlueSpawns : customMapRedSpawns)
                    : (customMapRedSpawns.length ? customMapRedSpawns : customMapBlueSpawns);
                if (list.length) spots.push(list[i % list.length]);
            }
        }
        const n = Math.min(spots.length, BOT_COUNT);
        for (let i = 0; i < n; i++) {
            const id = 'bot_' + (i + 1);
            if (otherPlayers[id] && bots[id]) continue;
            const sp = spots[i];
            const feetY = sp.y - 0.5; // Bot cell ke neeche (block ki top).
            const eyeY = feetY + 1.62;
            try { createOtherPlayerMesh(id, { x: sp.x, y: eyeY, z: sp.z, name: BOT_NAMES[i], yaw: 0, skin: '', gun1: 'ar9' }); } catch (e) { continue; }
            const bot = { id, name: BOT_NAMES[i], health: BOT_HEALTH, alive: true, respawnAt: 0, nextShotAt: performance.now() + 800 + Math.random() * 1200, tx: sp.x, tz: sp.z, homeX: sp.x, homeZ: sp.z, homeY: eyeY };
            bots[id] = bot;
            botNewWaypoint(bot);
            if (otherPlayers[id]) otherPlayers[id].isMoving = true;
        }
        return;
    }
    for (let i = 0; i < BOT_COUNT; i++) {
        const id = 'bot_' + (i + 1);
        if (otherPlayers[id] && bots[id]) continue;
        const pos = botSpawnPos();
        try { createOtherPlayerMesh(id, { x: pos.x, y: pos.y, z: pos.z, name: BOT_NAMES[i], yaw: 0, skin: '', gun1: 'ar9' }); } catch (e) { continue; }
        const bot = { id, name: BOT_NAMES[i], health: BOT_HEALTH, alive: true, respawnAt: 0, nextShotAt: performance.now() + 800 + Math.random() * 1200, tx: pos.x, tz: pos.z };
        bots[id] = bot;
        botNewWaypoint(bot);
        if (otherPlayers[id]) otherPlayers[id].isMoving = true;
    }
}
// 🤖 Bots registry clear — EXIT par meshes exitToLobby ke loop se hatenge.
function clearBots() { bots = {}; }
// 🤖 Tumhari goli/knife bot ko lagi — server ko mat bhejo (server bot
// ko nahi janta), local HP kam karo. Mar gaya to kill rewards + 3s respawn.
function botTakeDamage(botId, damage, isHeadshot, hitPoint) {
    const bot = bots[botId];
    const p = otherPlayers[botId];
    if (!bot || !p || !bot.alive) return;
    bot.health -= damage;
    if (bot.health > 0) return;
    bot.health = 0;
    bot.alive = false;
    bot.respawnAt = performance.now() + BOT_RESPAWN_MS;
    p.isDead = true; // animate() wala death fade/letna yahi se chalta hai.
    myKills++; matchKills++; matchPendingCoins += 100;
    const _now = performance.now();
    killChain = (_now - lastKillAt <= KILL_CHAIN_WINDOW_MS) ? killChain + 1 : 1;
    lastKillAt = _now;
    let xpGain = 15 * killChain;
    if (isHeadshot) xpGain += 5;
    if (!canJump) xpGain += 5; // 🦅 Hawa me reh ke mara.
    matchPendingXP += xpGain;
    try { if (typeof showKillPointsPopup === 'function') showKillPointsPopup(!!isHeadshot, false, !canJump, false, killChain); } catch (e) {}
    try { updateHUD(); } catch (e) {}
}
// 🤖 Bot dobara zinda — nayi jagah spawn, opacity/pose wapas (real
// player ke playerRespawned wala restore, wahi tareeqa).
function respawnBot(bot) {
    // 🤖 Placed bot (custom map) — apne ghar par respawn, random nahi.
    const pos = (bot.homeX !== undefined && bot.homeZ !== undefined && typeof isCustomMapGame !== 'undefined' && isCustomMapGame)
        ? { x: bot.homeX, z: bot.homeZ, y: (bot.homeY !== undefined ? bot.homeY : 1.62) }
        : botSpawnPos();
    const p = otherPlayers[bot.id];
    if (!p) {
        try { createOtherPlayerMesh(bot.id, { x: pos.x, y: pos.y, z: pos.z, name: bot.name, yaw: 0, skin: '', gun1: 'ar9' }); } catch (e) {}
    } else {
        p.isDead = false;
        p.mesh.rotation.set(0, Math.PI, 0);
        try { setPlayerScale(p.mesh, inGamePlayerSize); } catch (e) {}
        p.mesh.position.set(pos.x, pos.y - 1.62, pos.z);
        if (p.lastPos) p.lastPos.copy(p.mesh.position); else p.lastPos = p.mesh.position.clone();
        p.walkPhase = 0; p.walkAmount = 0;
        p.mesh.traverse((child) => {
            if (child.isMesh && child.material) {
                if (Array.isArray(child.material)) child.material.forEach((m) => { m.opacity = 1.0; });
                else child.material.opacity = 1.0;
            }
        });
        if (p.nameTag) {
            if (p.nameTag.material) p.nameTag.material.opacity = 1.0;
            p.nameTag.visible = true;
            p.nameTag.position.set(pos.x, (pos.y - 1.62) + 2.2, pos.z);
        }
        p.isMoving = true;
    }
    bot.health = BOT_HEALTH;
    bot.alive = true;
    bot.respawnAt = 0;
    bot.nextShotAt = performance.now() + 1000 + Math.random() * 1000;
    botNewWaypoint(bot);
}
// 🤖 Bot ki goli tumhe lagi — HP kam karo. Mar gaye to real death
// jaisa (YOU DIED, 3s me nayi jagah respawn).
function botDamagePlayer(bot, damage) {
    if (!gameStarted || isDeadLocal) return;
    myHealth -= damage;
    if (myHealth > 0) { try { updateHUD(); } catch (e) {} return; }
    myHealth = 0;
    myDeaths++; matchDeaths++; matchPendingCoins += 10; matchPendingXP += 10;
    killChain = 0; lastKillAt = 0;
    isDeadLocal = true;
    try { if (isScoped) setScope(false); } catch (e) {}
    try { stopAutoShotSounds(); } catch (e) {}
    try { if (camera) camera.position.y = 0.4; } catch (e) {}
    try { playSound('death'); } catch (e) {}
    try { showRespawnScreen(3); } catch (e) {}
    try { showGameNotification('🤖 ' + bot.name + ' killed you!'); } catch (e) {}
    try { updateHUD(); } catch (e) {}
    setTimeout(() => {
        if (!gameStarted) return;
        isDeadLocal = false;
        myHealth = 100;
        try { hideRespawnScreen(); } catch (e) {}
        try { if (camera) camera.position.set((Math.random() - 0.5) * 10, playerHeight, (Math.random() - 0.5) * 10); } catch (e) {}
        try { if (velocity) velocity.set(0, 0, 0); } catch (e) {}
        canJump = true;
        try { updateHUD(); } catch (e) {}
    }, 3000);
}
// 🤖 Bot fire — gun se tumhari taraf peeli tracer lakeer (80ms) +
// 30m ke andar awaz; distance ke hisab se hit chance (paas = zyada).
function botShootAtPlayer(bot) {
    if (isParkourMap) return; // 🏃 Parkour me bots bhi nahi marenge.
    const p = otherPlayers[bot.id];
    if (!p || !bot.alive || !camera) return;
    const bx = p.mesh.position.x, by = p.mesh.position.y + 1.4, bz = p.mesh.position.z;
    const dx = camera.position.x - bx, dy = camera.position.y - by, dz = camera.position.z - bz;
    const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (dist > BOT_SHOOT_RANGE) return;
    try {
        const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(bx, by, bz), new THREE.Vector3(camera.position.x, camera.position.y - 0.2, camera.position.z)]);
        const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xffcc00, transparent: true, opacity: 0.9 }));
        scene.add(line);
        setTimeout(() => { try { scene.remove(line); geo.dispose(); line.material.dispose(); } catch (e) {} }, 80);
    } catch (e) {}
    if (dist < 30) { try { playSound('shoot'); } catch (e) {} }
    const chance = dist < 12 ? 0.5 : (dist < 25 ? 0.35 : 0.22);
    if (Math.random() >= chance) return; // Miss — sirf tracer + awaz.
    try { spawnBloodSplatter(new THREE.Vector3(camera.position.x, camera.position.y - 0.2, camera.position.z)); } catch (e) {}
    try { playSound('hit'); } catch (e) {}
    botDamagePlayer(bot, BOT_DAMAGE);
}
// 🤖 Bots update — har frame animate() se: chalo, goli chalao, marne
// par 3s baad respawn. Player mara hua ho to bots sirf chalte hain.
function updateBots(delta) {
    if (!gameStarted || isEditorMode || !scene || !camera) return;
    if (Object.keys(bots).length === 0) { spawnBots(); return; }
    const now = performance.now();
    Object.values(bots).forEach((bot) => {
        const p = otherPlayers[bot.id];
        if (!p) return;
        if (!bot.alive) {
            if (now >= bot.respawnAt) respawnBot(bot);
            return;
        }
        const mx = p.mesh.position.x, mz = p.mesh.position.z;
        const pdx = camera.position.x - mx, pdz = camera.position.z - mz;
        const distPlayer = Math.sqrt(pdx * pdx + pdz * pdz);
        if (distPlayer < 2.5) { botNewWaypoint(bot); return; } // Chipakna nahi.
        let dx = bot.tx - mx, dz = bot.tz - mz;
        const dist = Math.sqrt(dx * dx + dz * dz);
        if (dist < 1.5) { botNewWaypoint(bot); return; }
        dx /= dist; dz /= dist;
        const step = BOT_SPEED * delta;
        p.mesh.position.x += dx * step;
        p.mesh.position.z += dz * step;
        const yawBot = Math.atan2(-dx, -dz);
        p.lastYaw = yawBot;
        p.mesh.rotation.y = yawBot + Math.PI;
        p.isMoving = true; // Walk animation animate() wale loop se chalti hai.
        if (p.nameTag) p.nameTag.position.set(p.mesh.position.x, p.mesh.position.y + 2.2, p.mesh.position.z);
        if (!isDeadLocal && distPlayer <= BOT_SHOOT_RANGE && now >= bot.nextShotAt) {
            bot.nextShotAt = now + BOT_FIRE_MIN_MS + Math.random() * (BOT_FIRE_MAX_MS - BOT_FIRE_MIN_MS);
            botShootAtPlayer(bot);
        }
    });
}


// 😂 EMOTES — Dance 💃 (4, dobara 4 = ruko) + Laugh 😂 (5, 2.5s).
// Doosre players ko dikhte hain: playerMovement me `emote` jata hai,
// server store + broadcast karta hai, animate() me pose lagta hai.
let myEmote = ''; // '' | 'dance' | 'laugh' (apna emote)
let myEmoteUntil = 0; // Laugh kab khatam (ms).
let myEmoteTime = 0; // Emote shuru hue kitna waqt (sec, pose ke liye).
const EMOTE_LAUGH_MS = 2500; // Laugh kitni der (2.5s).
function startEmote(type) {
    if (isParkourMap) return; // 🏃 Parkour me dance/laugh emotes nahi.
    if (!gameStarted || isDeadLocal || isDoingPushups || isInGameGunEditing || matchResultsOpen || isEditorMode) return;
    if (type === 'dance') {
        if (myEmote === 'dance') { stopEmote(); return; } // Dobara 4 = ruko.
        if (isScoped) setScope(false); // 🔭 Scope me dance nahi.
        myEmote = 'dance'; myEmoteUntil = 0; myEmoteTime = 0;
        try { showGameNotification('💃 Dancing! Press 4 again to stop.'); } catch (e) {}
        return;
    }
    if (type === 'laugh') {
        if (isScoped) setScope(false);
        myEmote = 'laugh'; myEmoteUntil = performance.now() + EMOTE_LAUGH_MS; myEmoteTime = 0;
        try { showGameNotification('😂 Hahaha!'); } catch (e) {}
    }
}
function stopEmote() {
    if (!myEmote) return;
    myEmote = ''; myEmoteUntil = 0; myEmoteTime = 0;
    // Gun wapas — current weapon ke hisab se (pushups me gun nahi).
    try {
        if (gun) gun.visible = (currentWeapon === 1) && !isDoingPushups;
        if (pistol) pistol.visible = (currentWeapon === 2) && !isDoingPushups;
        if (knife) knife.visible = (currentWeapon === 3) && !isDoingPushups;
    } catch (e) {}
}
function updateMyEmote(delta) {
    if (!myEmote) return;
    myEmoteTime += delta;
    if (myEmote === 'laugh' && performance.now() > myEmoteUntil) stopEmote();
}
// 😂 Emote pose — kisi bhi character parts par (doosra player / bot).
// Walk code har frame pose reset karta hai, is liye yahan current
// rotation se target ki taraf blend karo (amt 0..1, smooth in/out).
function applyEmotePose(parts, mesh, type, t, amt) {
    if (!parts || !mesh || !amt) return;
    const blend = (obj, prop, target) => { if (obj) obj[prop] += (target - obj[prop]) * amt; };
    if (type === 'dance') {
        // 💃 Dance — haath upar lehrao, pair alternate, sar jhoolao.
        const w = Math.sin(t * 5.0), w2 = Math.cos(t * 5.0);
        blend(parts.leftArmGroup.rotation, 'x', -2.3 + w * 0.45);
        blend(parts.leftArmGroup.rotation, 'z', 0.5 + w * 0.2);
        blend(parts.rightArmGroup.rotation, 'x', -2.3 + w2 * 0.45);
        blend(parts.rightArmGroup.rotation, 'z', -0.5 - w2 * 0.2);
        blend(parts.leftLeg.rotation, 'x', -0.45 + Math.sin(t * 4.4) * 0.45);
        blend(parts.rightLeg.rotation, 'x', -0.45 + Math.sin(t * 4.4 + Math.PI) * 0.45);
        blend(parts.leftKneeMesh.rotation, 'x', 0.5 + Math.max(0, Math.sin(t * 4.4 - 0.5)) * 0.5);
        blend(parts.rightKneeMesh.rotation, 'x', 0.5 + Math.max(0, Math.sin(t * 4.4 + Math.PI - 0.5)) * 0.5);
        blend(parts.head.rotation, 'x', -0.15 + Math.sin(t * 2.2) * 0.1);
        blend(parts.head.rotation, 'y', Math.sin(t * 2.2) * 0.45);
        mesh.rotation.z += (Math.sin(t * 2.2) * 0.12 - mesh.rotation.z) * amt;
        mesh.rotation.x += (0 - mesh.rotation.x) * amt;
    } else if (type === 'laugh') {
        // 😂 Laugh — aage jhuko, haath pait par, sar hilao (tez shake).
        const sh = Math.sin(t * 10);
        blend(parts.leftArmGroup.rotation, 'x', -1.0 + sh * 0.18);
        blend(parts.rightArmGroup.rotation, 'x', -1.0 - sh * 0.18);
        blend(parts.leftElbowMesh.rotation, 'x', -0.8 + sh * 0.2);
        blend(parts.rightElbowMesh.rotation, 'x', -0.8 - sh * 0.2);
        blend(parts.leftLeg.rotation, 'x', -0.25);
        blend(parts.rightLeg.rotation, 'x', -0.25);
        blend(parts.head.rotation, 'x', 0.45 + sh * 0.08);
        blend(parts.head.rotation, 'y', Math.sin(t * 7) * 0.15);
        mesh.rotation.x += (0.28 - mesh.rotation.x) * amt;
        mesh.rotation.z += (Math.sin(t * 9) * 0.05 - mesh.rotation.z) * amt;
    }
}
// 😂 Emote bar — weapon bar ke upar 2 buttons (💃 Dance / 😂 Laugh).
// Keyboard (4/5) hi asal rasta hai — pointer lock me click nahi hota,
// is liye button ke liye pehle Esc dabao, phir click karo.
let emoteBarBuilt = false;
function createEmoteBar() {
    if (typeof document === 'undefined') return;
    const old = document.getElementById('emote-bar');
    if (old) { old.style.display = 'flex'; emoteBarBuilt = true; return; }
    if (emoteBarBuilt) return;
    const bar = document.createElement('div');
    bar.id = 'emote-bar';
    bar.style.cssText = 'position:absolute;bottom:84px;left:50%;transform:translateX(-50%);display:flex;gap:8px;z-index:100;font-family:monospace;';
    bar.innerHTML =
        '<button data-emote="dance" style="padding:8px 12px;font-size:13px;font-weight:900;background:rgba(8,12,26,0.85);color:#fff;border:2px solid rgba(255,255,255,0.3);border-radius:8px;cursor:pointer;">💃 Dance <span style="font-size:10px;color:#aaa;">4</span></button>' +
        '<button data-emote="laugh" style="padding:8px 12px;font-size:13px;font-weight:900;background:rgba(8,12,26,0.85);color:#fff;border:2px solid rgba(255,255,255,0.3);border-radius:8px;cursor:pointer;">😂 Laugh <span style="font-size:10px;color:#aaa;">5</span></button>';
    document.body.appendChild(bar);
    emoteBarBuilt = true;
    bar.querySelectorAll('[data-emote]').forEach((b) => {
        b.addEventListener('click', () => { try { document.exitPointerLock(); } catch (e) {} startEmote(b.getAttribute('data-emote')); });
    });
}

function createOtherPlayerMesh(id, playerData) {
    if (otherPlayers[id]) return;

    const steveChar = createSteveCharacter(id, true);
    // 🎨 Har player ki APNI skin — server se aayi hui skin lagao, apni
    // (currentSkin) nahi. createSteveCharacter ne currentSkin laga di hai,
    // is liye yahan uski apni skin se override karo.
    let _pSkin, _pSkinCode;
    if (typeof playerData.skin === 'string' && playerData.skin) {
        const _s = decodeSkinCode(playerData.skin);
        if (_s) { _pSkin = _s; _pSkinCode = playerData.skin; applySkinToCharacter(steveChar, _s); }
        else { const _baked = (typeof DEFAULT_SKIN_CODE === 'string' && DEFAULT_SKIN_CODE) ? decodeSkinCode(DEFAULT_SKIN_CODE) : null; if (_baked) { _pSkin = _baked; _pSkinCode = DEFAULT_SKIN_CODE; applySkinToCharacter(steveChar, _baked); } }
    } else if (playerData.skin === '') {
        _pSkin = null; _pSkinCode = '';
        restoreSkinToCharacter(steveChar);
    } else {
        // playerData.skin undefined hai (purana server, skin nahi aayi).
        // Apni skin mat lagao — warna doosre player par TUMHARI skin
        // dikhegi (Flash ki skin Tech par, Tech ki Flash par — cross).
        // Baked default (Alex) lagao taake cross na ho.
        const _baked = (typeof DEFAULT_SKIN_CODE === 'string' && DEFAULT_SKIN_CODE) ? decodeSkinCode(DEFAULT_SKIN_CODE) : null;
        if (_baked) { _pSkin = _baked; _pSkinCode = DEFAULT_SKIN_CODE; applySkinToCharacter(steveChar, _baked); }
        // (agar baked bhi nahi hai to currentSkin hi rehne do.)
    }
    const playerMesh = steveChar.group;
    // 💪 Pushup (P) — mesh aage let-ta hai (rotation.x) aur yaw bhi lagta
    // hai (rotation.y). Default order 'XYZ' me yaw pitch ke BAAD lagta
    // hai — pitch ke baad Y axis horizontal ho jata hai, to yaw body ko
    // side (right) ki taraf roll kar deta hai. 'YXZ' me yaw PEHLE lagta
    // hai (khade ho kar, vertical axis par), phir pitch local X par —
    // banda munh ke ball (face-down) let-ta hai, jis taraf dekh raha ho.
    playerMesh.rotation.order = 'YXZ';

    const playerGunGroup = new THREE.Group();
    // Game ke ander doosre player ki gun: saved in-game editor pose lagti hai
    // (default: pichla shift -0.44, 1.55, 0.15). Lobby/first-person gun alag hain.
    playerGunGroup.position.set(inGameGunPosX, inGameGunPosY, inGameGunPosZ);
    playerGunGroup.rotation.set(inGameGunRotX * Math.PI / 180, inGameGunRotY * Math.PI / 180, 0);
    // 🎒 Doosre player ki gun uske equipped slot-1 gun se (AR-9 ya VITA).
    // Purani position (0, -0.3, 0.3) par, taake editor ki baked position
    // na badle. Size lobby gun wali (lobbyGunScale) — game me bhi wahi.
    const _pg1 = (playerData && playerData.gun1 === 'vita') ? 'vita' : 'ar9';
    const _pGun = _pg1 === 'vita' ? buildVitaSniper() : buildAR9Gun();
    _pGun.position.set(0, -0.3, 0.3);
    _pGun.scale.set(lobbyGunScale, lobbyGunScale, lobbyGunScale);
    playerGunGroup.add(_pGun);
    playerGunGroup.userData.gunMesh = _pGun;
    playerGunGroup.userData.gun1 = _pg1;

    // Registry sirf is liye hai taake panel se gun ki live position/
    // rotation badli ja sake. Click se editor khulna band hai, isliye
    // koi click/hit box nahi hai — fire hamesha goli hi chalegi.
    inGameGunGroups.push(playerGunGroup);

    playerMesh.add(playerGunGroup);
    // Body ka yaw = look yaw (poora banda ghoomta hai, head alag nahi).
    const bodyYaw0 = playerData.yaw || 0;
    playerMesh.rotation.y = bodyYaw0 + Math.PI + inGamePlayerRotate * Math.PI / 180;
    setPlayerScale(playerMesh, inGamePlayerSize);
    playerMesh.position.set(playerData.x, playerData.y - 1.62, playerData.z);
    scene.add(playerMesh);

    // 🔫 Gun ko right hand (arm) se PIN karo — haath ke saath upar/neeche
    // jayegi. attach() world pose barkarar rakhte hue parent badalta hai,
    // is liye gun wahi rehti hai jahan editor ne rakhi thi, bas ab woh
    // haath ki child hai.
    playerGunGroup.userData.armGroup = steveChar.rightArmGroup;
    playerGunGroup.userData.playerMesh = playerMesh;
    steveChar.rightArmGroup.attach(playerGunGroup);

    const nameTag = createNameTag(playerData.name || "Player");
    nameTag.position.set(playerData.x, playerData.y + 0.58, playerData.z);
    scene.add(nameTag);

    playerMesh.traverse((child) => {
        if (child.isMesh && child.userData && child.userData.bodyPart) { targets.push(child); }
        // 🌑 Shadow — poora player (body + gun) shadow daalta hai.
        if (child.isMesh && child.visible) child.castShadow = true;
    });

    otherPlayers[id] = { mesh: playerMesh, nameTag: nameTag, isDead: false, gunGroup: playerGunGroup, gun1: _pg1, gunSkins: (playerData && playerData.gunSkins && typeof playerData.gunSkins === 'object' ? playerData.gunSkins : {}), parts: steveChar, skin: _pSkin, skinCode: _pSkinCode, lastYaw: (playerData.yaw || 0), lastPos: null, walkPhase: 0, walkAmount: 0, isMoving: false, isCrouching: false, isDoingPushups: false, pushupAmount: 0, pushupPhase: 0, emote: '', emoteTime: 0, emoteAmount: 0, name: (playerData && playerData.name) || 'Player', playerId: (playerData && playerData.playerId) || '', score: (playerData && playerData.matchCoins) || 0, kills: (playerData && playerData.matchKills) || 0, deaths: (playerData && playerData.matchDeaths) || 0, parkourBestMs: (playerData && playerData.parkourBestMs) || 0, inGame: !!(playerData && playerData.inGame) };
    // 🎨 Uske gun par uski gun skin lagao (server se aayi).
    try { applyOtherPlayerGunSkin(id); } catch (e) {}
}

// 🎨 Doosre player ki gun par uski GUN SKIN lagao (server se aayi).
// p.gunSkins = { gunId: {custom, pixels} } — uski equipped skins.
function applyOtherPlayerGunSkin(id) {
    try {
        const p = otherPlayers[id];
        if (!p || !p.gunGroup || !p.gunGroup.userData.gunMesh) return;
        const gs = p.gunSkins || {};
        const skin = gs[p.gun1];
        if (!skin || !Array.isArray(skin.pixels)) {
            // Koi skin nahi — default rang (sirf tab jab pehle skin lagi ho).
            const g = p.gunGroup.userData.gunMesh;
            let hasCloned = false;
            g.traverse((c) => { if (c.isMesh && c.userData.gunSkinCloned) hasCloned = true; });
            if (hasCloned) applyGunSkinToGroup(g, gunSkinDefaultPixels(p.gun1));
            return;
        }
        applyGunSkinToGroup(p.gunGroup.userData.gunMesh, skin);
    } catch (e) {}
}

// 🎒 Doosre player ki slot-1 gun badlo (AR-9 ↔ VITA) — jab wo inventory
// se gun badle to uski gun bhi badal jaye. Purani gun hatao, nayi lagao.
function setOtherPlayerGun(id, gun1) {
    const p = otherPlayers[id];
    if (!p || !p.gunGroup) return;
    if (p.gun1 === gun1) return;
    const g = p.gunGroup;
    if (g.userData.gunMesh) { try { g.remove(g.userData.gunMesh); } catch (e) {} }
    const ng = gun1 === 'vita' ? buildVitaSniper() : buildAR9Gun();
    ng.position.set(0, -0.3, 0.3);
    ng.scale.set(lobbyGunScale, lobbyGunScale, lobbyGunScale);
    g.add(ng);
    g.userData.gunMesh = ng;
    g.userData.gun1 = gun1;
    p.gun1 = gun1;
    // 🎨 Nayi gun par bhi uski skin lagao.
    try { applyOtherPlayerGunSkin(id); } catch (e) {}
    try {
        g.traverse((child) => { if (child.isMesh && child.visible) child.castShadow = true; });
    } catch (e) {}
}

function setupPointerLock() {
    const blocker = document.getElementById('blocker');
    renderer.domElement.addEventListener('click', () => {
        if (gameStarted && !isLocked && !isDeadLocal) { document.body.requestPointerLock(); }
    });
    if (blocker) {
        blocker.addEventListener('click', () => {
            if (gameStarted && !isDeadLocal) { document.body.requestPointerLock(); }
        });
    }
    document.addEventListener('pointerlockchange', () => {
        if (document.pointerLockElement === document.body) {
            isLocked = true;
            if (typeof closeInGameGunEditor === 'function') closeInGameGunEditor();
            if (blocker) blocker.style.display = 'none';
        } else {
            isLocked = false;
            // 🔭 Pointer lock chhuta (Esc/chat/editor) to scope band karo.
            if (isScoped) setScope(false);
            // ⏸️ Esc dabane par game STOP nahi honi chahiye — blocker
            // (Click to Start) na dikhao, game chalti rahe. Player canvas
            // par click karke pointer lock wapas le le (click handler upar).
            // (Pehle yahan blocker 'flex' hota tha — game ruk jati thi.)
        }
    });
    document.addEventListener('mousemove', (e) => {
        if (!isLocked || !gameStarted) return;
        // 🔭 Scope me mouse halka (35%) — nishana bilkul theek lage.
        const mouseSensitivity = isScoped ? 0.0007 : 0.002;
        pitch -= e.movementY * mouseSensitivity;
        pitch = Math.max(-Math.PI / 2.2, Math.min(Math.PI / 2.2, pitch));
        // Mouse left/right: poora banda (body) ghoomta hai — head alag se
        // nahi ghoomta (90° head yaw hata diya gaya).
        yaw -= e.movementX * mouseSensitivity;
    });
}

function setupMobileControls() {
    if (!isMobile) return;
    const oldUI = document.getElementById('mobile-controls-ui');
    if (oldUI) oldUI.remove();
    const ui = document.createElement('div');
    ui.id = 'mobile-controls-ui';
    ui.style.position = 'fixed';
    ui.style.top = '0'; ui.style.left = '0'; ui.style.width = '100vw'; ui.style.height = '100vh';
    ui.style.pointerEvents = 'none'; ui.style.zIndex = '99999';
    // 📱 Mobile controls — joystick (left) + look (right drag) + buttons.
    // MULTI-TOUCH: har ungli ka apna touch id hai, is liye joystick,
    // look, fire, jump sab EK SAATH chalte hain (bari bari nahi).
    ui.innerHTML = `
        <div id="joystick-zone" style="position: absolute; bottom: 24px; left: 20px; width: 140px; height: 140px; background: rgba(255,255,255,0.08); border: 2px solid rgba(255,255,255,0.3); border-radius: 50%; pointer-events: auto; touch-action: none;">
            <div id="joystick-thumb" style="position: absolute; top: 45px; left: 45px; width: 50px; height: 50px; background: rgba(0,255,204,0.7); border-radius: 50%; pointer-events: none;"></div>
        </div>
        <button data-mbtn="fire" style="position: absolute; bottom: 30px; right: 24px; width: 78px; height: 78px; border-radius: 50%; background: rgba(255,60,40,0.75); border: 2px solid rgba(255,255,255,0.5); color: #fff; font-size: 15px; font-weight: 900; font-family: monospace; pointer-events: auto; touch-action: none;">FIRE</button>
        <button data-mbtn="jump" style="position: absolute; bottom: 122px; right: 30px; width: 60px; height: 60px; border-radius: 50%; background: rgba(0,180,255,0.6); border: 2px solid rgba(255,255,255,0.5); color: #fff; font-size: 12px; font-weight: 900; font-family: monospace; pointer-events: auto; touch-action: none;">JUMP</button>
        <button data-mbtn="crouch" style="position: absolute; bottom: 122px; right: 102px; width: 60px; height: 60px; border-radius: 50%; background: rgba(255,200,0,0.6); border: 2px solid rgba(255,255,255,0.5); color: #fff; font-size: 11px; font-weight: 900; font-family: monospace; pointer-events: auto; touch-action: none;">CROUCH</button>
        <button data-mbtn="w1" style="position: absolute; bottom: 196px; right: 30px; width: 44px; height: 44px; border-radius: 10px; background: rgba(255,255,255,0.2); border: 2px solid rgba(255,255,255,0.4); color: #fff; font-size: 15px; font-weight: 900; font-family: monospace; pointer-events: auto; touch-action: none;">1</button>
        <button data-mbtn="w2" style="position: absolute; bottom: 196px; right: 82px; width: 44px; height: 44px; border-radius: 10px; background: rgba(255,255,255,0.2); border: 2px solid rgba(255,255,255,0.4); color: #fff; font-size: 15px; font-weight: 900; font-family: monospace; pointer-events: auto; touch-action: none;">2</button>
        <button data-mbtn="w3" style="position: absolute; bottom: 196px; right: 134px; width: 44px; height: 44px; border-radius: 10px; background: rgba(255,255,255,0.2); border: 2px solid rgba(255,255,255,0.4); color: #fff; font-size: 15px; font-weight: 900; font-family: monospace; pointer-events: auto; touch-action: none;">3</button>
        <button data-mbtn="dance" style="position: absolute; bottom: 180px; left: 20px; width: 56px; height: 56px; border-radius: 50%; background: rgba(255,100,200,0.6); border: 2px solid rgba(255,255,255,0.5); color: #fff; font-size: 24px; font-family: monospace; pointer-events: auto; touch-action: none;">💃</button>
        <button data-mbtn="laugh" style="position: absolute; bottom: 180px; left: 84px; width: 56px; height: 56px; border-radius: 50%; background: rgba(255,200,0,0.6); border: 2px solid rgba(255,255,255,0.5); color: #fff; font-size: 24px; font-family: monospace; pointer-events: auto; touch-action: none;">😂</button>
        <button id="mobile-chat-btn" style="position: absolute; top: 16px; right: 16px; width: 48px; height: 48px; border-radius: 50%; background: rgba(0,255,204,0.25); border: 2px solid rgba(0,255,204,0.6); color: #fff; font-size: 22px; font-family: monospace; pointer-events: auto; touch-action: none;">💬</button>
    `;
    document.body.appendChild(ui);

    const zone = document.getElementById('joystick-zone');
    const thumb = document.getElementById('joystick-thumb');
    const JOY_R = 45; // Thumb centre se max offset (px).
    const setThumb = (dx, dy) => {
        if (!thumb) return;
        thumb.style.left = (45 + dx) + 'px';
        thumb.style.top = (45 + dy) + 'px';
    };
    const updateJoystick = (t) => {
        let dx = t.clientX - joystickCenter.x;
        let dy = t.clientY - joystickCenter.y;
        const len = Math.hypot(dx, dy);
        if (len > JOY_R) { dx = dx / len * JOY_R; dy = dy / len * JOY_R; }
        setThumb(dx, dy);
        // Upar dabao = aage (mobileMoveZ +), dayein = right (mobileMoveX +).
        mobileMoveX = dx / JOY_R;
        mobileMoveZ = -dy / JOY_R;
    };
    const resetJoystick = () => {
        joystickTouchId = null;
        mobileMoveX = 0; mobileMoveZ = 0;
        setThumb(0, 0);
    };
    // Joystick — sirf is ungli (touch id) ko track karo, baaki ungliyan
    // (look/fire) alag se chalti rehti hain.
    if (zone) {
        zone.addEventListener('touchstart', (e) => {
            if (joystickTouchId !== null) return;
            const t = e.changedTouches[0];
            const r = zone.getBoundingClientRect();
            joystickCenter = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
            joystickTouchId = t.identifier;
            updateJoystick(t);
            e.preventDefault();
        }, { passive: false });
        zone.addEventListener('touchmove', (e) => {
            for (const t of e.changedTouches) {
                if (t.identifier === joystickTouchId) { updateJoystick(t); e.preventDefault(); }
            }
        }, { passive: false });
        const joyEnd = (e) => {
            for (const t of e.changedTouches) {
                if (t.identifier === joystickTouchId) resetJoystick();
            }
        };
        zone.addEventListener('touchend', joyEnd);
        zone.addEventListener('touchcancel', joyEnd);
    }
    // Look — screen par kahin bhi drag karo (joystick/buttons ke ilawa).
    // Har touch ka apna id hai, is liye joystick dabaye hue bhi look chalta hai.
    // Document listeners sirf ek baar lagte hain (dobara game start par duplicate na hon).
    if (!window._mobileTouchBound) {
        window._mobileTouchBound = true;
        const onTouchStart = (e) => {
            if (!gameStarted || isDeadLocal) return;
            for (const t of e.changedTouches) {
                const el = (t.target && t.target.closest) ? t.target.closest('#joystick-zone, [data-mbtn], #mobile-chat-btn, #chat-container, #chat-input, button, input') : null;
                if (el) continue; // Joystick/button/chat par touch — look nahi.
                if (lookTouchId !== null) continue; // Ek look touch hi kaafi hai.
                lookTouchId = t.identifier;
                lookLast = { x: t.clientX, y: t.clientY };
            }
        };
        const onTouchMove = (e) => {
            if (!gameStarted || isDeadLocal) return;
            for (const t of e.changedTouches) {
                if (t.identifier !== lookTouchId) continue;
                const dx = t.clientX - lookLast.x;
                const dy = t.clientY - lookLast.y;
                lookLast = { x: t.clientX, y: t.clientY };
                // Mouse jaisi sensitivity (touch par thori zyada).
                pitch -= dy * 0.004;
                pitch = Math.max(-Math.PI / 2.2, Math.min(Math.PI / 2.2, pitch));
                yaw -= dx * 0.004;
                e.preventDefault();
            }
        };
        const onTouchEnd = (e) => {
            for (const t of e.changedTouches) {
                if (t.identifier === lookTouchId) lookTouchId = null;
            }
        };
        document.addEventListener('touchstart', onTouchStart, { passive: true });
        document.addEventListener('touchmove', onTouchMove, { passive: false });
        document.addEventListener('touchend', onTouchEnd);
        document.addEventListener('touchcancel', onTouchEnd);
    }

    // Buttons — har button apni ungli se chalta hai (multi-touch).
    const bindBtn = (name, down, up) => {
        const b = ui.querySelector(`[data-mbtn="${name}"]`);
        if (!b) return;
        b.addEventListener('touchstart', (e) => { e.preventDefault(); down(b); }, { passive: false });
        if (up) {
            b.addEventListener('touchend', (e) => { e.preventDefault(); up(b); }, { passive: false });
            b.addEventListener('touchcancel', (e) => { up(b); });
        }
    };
    // FIRE — dabaye rakho to AR-9 auto-fire (isMouseHeld), choro to band.
    bindBtn('fire',
        () => { if (!gameStarted || isDeadLocal) return; isMouseHeld = true; lastAutoShotTime = performance.now(); shoot({ button: 0 }); },
        () => { isMouseHeld = false; try { stopAutoShotSounds(); } catch (e) {} });
    // JUMP — tap karo to jump.
    bindBtn('jump', () => { if (gameStarted && !isDeadLocal) performJump(); });
    // CROUCH — tap karo to crouch on/off (toggle).
    bindBtn('crouch', (b) => {
        if (!gameStarted || isDeadLocal) return;
        // 🧍 Khade hone se pehle headroom check (Shift release jaisa).
        if (!isCrouching && isCustomMapGame && camera) {
            const _fy = camera.position.y - playerHeight;
            if (!editorCanStand(camera.position.x, camera.position.z, _fy)) return;
        }
        isCrouching = !isCrouching;
        b.style.background = isCrouching ? 'rgba(255,200,0,0.9)' : 'rgba(255,200,0,0.6)';
    });
    // Weapons 1/2/3.
    bindBtn('w1', () => { if (gameStarted && !isDeadLocal) switchWeapon(1); });
    bindBtn('w2', () => { if (gameStarted && !isDeadLocal) switchWeapon(2); });
    bindBtn('w3', () => { if (gameStarted && !isDeadLocal) switchWeapon(3); });
    // 😂 Mobile emote buttons — 💃 dance (toggle), 😂 laugh.
    bindBtn('dance', () => { if (gameStarted && !isDeadLocal) startEmote('dance'); });
    bindBtn('laugh', () => { if (gameStarted && !isDeadLocal) startEmote('laugh'); });

    // 💬 Chat icon — dabao to chat khule, dobara dabao to band.
    const chatBtn = document.getElementById('mobile-chat-btn');
    if (chatBtn) {
        chatBtn.addEventListener('touchstart', (e) => { e.preventDefault(); toggleMobileChat(); }, { passive: false });
        chatBtn.addEventListener('click', (e) => { e.preventDefault(); toggleMobileChat(); });
    }
    injectMobileStyles();
}

// 💬 Mobile chat — icon dabao to chat kholo (input focus = keyboard),
// dobara dabao to band. Desktop par Enter/T wala rasta waisa hi hai.
function toggleMobileChat() {
    const chatContainer = document.getElementById('chat-container');
    const chatInputWrapper = document.getElementById('chat-input-wrapper');
    const chatInput = document.getElementById('chat-input');
    if (!chatContainer) return;
    if (mobileChatOpen) {
        if (chatHideTimer) { clearTimeout(chatHideTimer); chatHideTimer = null; }
        chatContainer.style.opacity = '0';
        setTimeout(() => { if (!mobileChatOpen) chatContainer.style.display = 'none'; }, 200);
        if (chatInput) chatInput.blur();
        mobileChatOpen = false;
        return;
    }
    if (chatHideTimer) { clearTimeout(chatHideTimer); chatHideTimer = null; }
    chatContainer.style.opacity = '1';
    chatContainer.style.display = 'flex';
    if (chatInputWrapper) chatInputWrapper.style.display = 'flex';
    if (chatInput) chatInput.focus();
    mobileChatOpen = true;
}

// 📱 Mobile layout — chhoti screen ke hisab se HUD chhota + upar,
// weapon bar buttons ke upar, chat container screen ke hisab se.
let mobileStylesInjected = false;
function injectMobileStyles() {
    if (mobileStylesInjected) return;
    mobileStylesInjected = true;
    const s = document.createElement('style');
    s.id = 'mobile-styles';
    s.textContent = `
        #weapon-bar { bottom: 180px !important; transform: scale(0.85); transform-origin: bottom center; }
        #match-timer { font-size: 20px !important; padding: 5px 16px !important; top: 10px !important; }
        #score-dots { top: 10px !important; left: 10px !important; font-size: 13px !important; }
        #hud { bottom: auto !important; top: 56px !important; left: 10px !important; font-size: 13px !important; }
        #chat-container { width: 92vw !important; max-width: 420px !important; left: 4vw !important; bottom: 190px !important; }
        #chat-messages { max-height: 130px !important; }
        #crosshair { width: 10px !important; height: 10px !important; }
    `;
    document.head.appendChild(s);
}

// 📱 MOBILE LOBBY — desktop layout (1600x900) chhoti landscape screen
// par fit nahi hota (character cut, menu buttons nazar nahi aate). Is liye
// mobile par lobby items ko compact layout me dobara lagao (CSS !important
// se inline desktop positions override). Desktop layout bilkul waisa hi hai.
// Viewport units (vw/vh) se layout khud screen ke hisaab se fit hota hai —
// koi bhi phone ho, poori lobby dikhegi (transform scale hata diya — wo
// layout ko corner me chhota kar deta tha). Overlay scrollable bhi hai,
// taake chhoti screen par bhi sab kuch dekh sako.
// 📱 MOBILE VIEWPORT HEIGHT FIX — mobile browsers me 100vh asal visible
// screen se BARA hota hai (browser toolbar neeche chhup jata hai), is liye
// bottom wali cheezein (PLAY, ANYMAYS card, neeche wale menu buttons)
// toolbar ke peeche cut ho jati thin. Asal visible height JS se naap ke
// --vh variable me rakho, aur saari vh positioning usi se karo.
function setMobileVh() {
    if (!isMobile) return;
    const vh = window.innerHeight * 0.01;
    document.documentElement.style.setProperty('--vh', vh + 'px');
}
let mobileLobbyStylesInjected = false;
function injectMobileLobbyStyles() {
    if (mobileLobbyStylesInjected) return;
    mobileLobbyStylesInjected = true;
    const s = document.createElement('style');
    s.id = 'mobile-lobby-styles';
    s.textContent = `
        #name-overlay { overflow-y: auto !important; overflow-x: hidden !important; height: calc(var(--vh, 1vh) * 100) !important; }
        canvas { height: calc(var(--vh, 1vh) * 100) !important; }
        body { height: calc(var(--vh, 1vh) * 100) !important; overflow: hidden !important; }
        #lobby-title { left: 50% !important; top: calc(var(--vh, 1vh) * 1) !important; transform: translateX(-50%) !important; }
        #lobby-logo-img { width: min(220px, 58vw) !important; height: auto !important; }
        [data-lobby-item="playercard"] { left: 1vw !important; top: calc(var(--vh, 1vh) * 2) !important; width: 24vw !important; min-width: 170px !important; padding: calc(var(--vh, 1vh) * 1.5) 1vw !important; font-size: clamp(11px, 1.5vw, 14px) !important; }
        [data-lobby-item="pfp"] { left: 26vw !important; top: calc(var(--vh, 1vh) * 2) !important; width: 6.5vw !important; height: 6.5vw !important; min-width: 44px !important; min-height: 44px !important; }
        [data-lobby-item="menu_HUB"] { left: 1vw !important; top: calc(var(--vh, 1vh) * 34) !important; width: 13.5vw !important; min-width: 100px !important; padding: calc(var(--vh, 1vh) * 1.2) 1vw !important; font-size: clamp(11px, 1.5vw, 14px) !important; }
        [data-lobby-item="menu_STORE"] { left: 1vw !important; top: calc(var(--vh, 1vh) * 44) !important; width: 13.5vw !important; min-width: 100px !important; padding: calc(var(--vh, 1vh) * 1.2) 1vw !important; font-size: clamp(11px, 1.5vw, 14px) !important; }
        [data-lobby-item="menu_SERVERS"] { left: 1vw !important; top: calc(var(--vh, 1vh) * 54) !important; width: 13.5vw !important; min-width: 100px !important; padding: calc(var(--vh, 1vh) * 1.2) 1vw !important; font-size: clamp(11px, 1.5vw, 14px) !important; }
        [data-lobby-item="menu_QUESTS"] { left: 1vw !important; top: calc(var(--vh, 1vh) * 64) !important; width: 13.5vw !important; min-width: 100px !important; padding: calc(var(--vh, 1vh) * 1.2) 1vw !important; font-size: clamp(11px, 1.5vw, 14px) !important; }
        [data-lobby-item="menu_FRIENDS"] { left: 15.5vw !important; top: calc(var(--vh, 1vh) * 34) !important; width: 13.5vw !important; min-width: 100px !important; padding: calc(var(--vh, 1vh) * 1.2) 1vw !important; font-size: clamp(11px, 1.5vw, 14px) !important; }
        [data-lobby-item="menu_INVENTORY"] { left: 15.5vw !important; top: calc(var(--vh, 1vh) * 44) !important; width: 13.5vw !important; min-width: 100px !important; padding: calc(var(--vh, 1vh) * 1.2) 1vw !important; font-size: clamp(11px, 1.5vw, 14px) !important; }
        [data-lobby-item="menu_EDITOR"] { left: 15.5vw !important; top: calc(var(--vh, 1vh) * 54) !important; width: 13.5vw !important; min-width: 100px !important; padding: calc(var(--vh, 1vh) * 1.2) 1vw !important; font-size: clamp(11px, 1.5vw, 14px) !important; }
        [data-lobby-item="menu_SKINS"] { left: 15.5vw !important; top: calc(var(--vh, 1vh) * 64) !important; width: 13.5vw !important; min-width: 100px !important; padding: calc(var(--vh, 1vh) * 1.2) 1vw !important; font-size: clamp(11px, 1.5vw, 14px) !important; }
        [data-lobby-item="play"] { left: auto !important; right: 1.5vw !important; top: auto !important; bottom: calc(var(--vh, 1vh) * 3) !important; width: 16vw !important; min-width: 110px !important; padding: calc(var(--vh, 1vh) * 1.8) 1vw !important; font-size: clamp(16px, 2.4vw, 22px) !important; }
        [data-lobby-item="ready"] { left: 1.5vw !important; right: auto !important; top: auto !important; bottom: calc(var(--vh, 1vh) * 3) !important; width: 16vw !important; min-width: 110px !important; padding: calc(var(--vh, 1vh) * 1.8) 1vw !important; font-size: clamp(16px, 2.4vw, 22px) !important; }
        [data-lobby-item="charname"] { left: 50% !important; top: calc(var(--vh, 1vh) * 46) !important; transform: translateX(-50%) !important; width: 20vw !important; min-width: 150px !important; height: calc(var(--vh, 1vh) * 7) !important; min-height: 26px !important; font-size: clamp(11px, 1.5vw, 14px) !important; }
        [data-lobby-item="logout"] { left: auto !important; right: 1vw !important; top: calc(var(--vh, 1vh) * 2) !important; width: 10vw !important; min-width: 74px !important; padding: calc(var(--vh, 1vh) * 1) 1vw !important; font-size: clamp(10px, 1.3vw, 12px) !important; }
        [data-lobby-item="private"], [data-lobby-item="join"], [data-lobby-item="play_settings"], [data-lobby-item="copy_layout"], [data-lobby-item="reset_layout"], [data-lobby-item="wwp"] { display: none !important; }
        #lobby-card { left: 50% !important; top: auto !important; bottom: calc(var(--vh, 1vh) * 2) !important; transform: translateX(-50%) !important; width: 38vw !important; min-width: 280px !important; max-width: 46vw !important; max-height: calc(var(--vh, 1vh) * 34) !important; overflow-y: auto !important; font-size: clamp(11px, 1.4vw, 13px) !important; }
    `;
    document.head.appendChild(s);
}
// chalega. Portrait me ye overlay dikhega aur game start nahi hoga;
// landscape ghumate hi overlay gayab + game start (ya wapis chalu).
function isLandscape() {
    return window.innerWidth > window.innerHeight;
}
function setupRotateOverlay() {
    if (!isMobile) return;
    if (document.getElementById('rotate-overlay')) return;
    const ov = document.createElement('div');
    ov.id = 'rotate-overlay';
    ov.style.position = 'fixed';
    ov.style.top = '0'; ov.style.left = '0'; ov.style.width = '100vw'; ov.style.height = 'calc(var(--vh, 1vh) * 100)';
    ov.style.background = 'rgba(5,10,25,0.97)';
    ov.style.zIndex = '1000000';
    ov.style.display = 'none';
    ov.style.flexDirection = 'column';
    ov.style.alignItems = 'center';
    ov.style.justifyContent = 'center';
    ov.style.color = '#fff';
    ov.style.fontFamily = 'monospace';
    ov.style.textAlign = 'center';
    ov.style.pointerEvents = 'auto';
    ov.innerHTML = `
        <div style="font-size: 64px; margin-bottom: 16px;">🔄</div>
        <div style="font-size: 22px; font-weight: 900; margin-bottom: 8px;">ROTATE YOUR PHONE</div>
        <div style="font-size: 15px; color: #00ffcc;">The game only runs in landscape mode.<br>Turn your phone sideways 📱↻</div>
    `;
    document.body.appendChild(ov);
    // Rotate/resize par overlay update karo (ek hi listener, duplicate nahi).
    if (!window._rotateOverlayBound) {
        window._rotateOverlayBound = true;
        window.addEventListener('resize', () => { try { setMobileVh(); } catch (e) {} updateRotateOverlay(); });
        window.addEventListener('orientationchange', () => { setTimeout(() => { try { setMobileVh(); } catch (e) {} updateRotateOverlay(); }, 150); });
    }
    updateRotateOverlay();
}
function showRotateOverlay() {
    const ov = document.getElementById('rotate-overlay');
    if (ov) { ov.style.display = 'flex'; }
}
function updateRotateOverlay() {
    // 📱 Rotate/resize par lobby scale bhi update karo (screen fit rahe).
    const ov = document.getElementById('rotate-overlay');
    if (!ov || !isMobile) return;
    if (isLandscape()) {
        ov.style.display = 'none';
        // PLAY dabake landscape ka intezar kar raha tha — ab game start karo.
        if (waitingForLandscape && !gameStarted) {
            waitingForLandscape = false;
            const n = waitingPlayerName;
            waitingPlayerName = '';
            startGameWithPlayer(n);
            return;
        }
        // Mid-game portrait se wapis — movement reset (player ruk jaye).
        if (gameStarted) { mobileMoveX = 0; mobileMoveZ = 0; joystickTouchId = null; lookTouchId = null; }
    } else {
        ov.style.display = 'flex';
        // Portrait me movement + firing roko (player aage na badhe, goli na chale).
        mobileMoveX = 0; mobileMoveZ = 0; joystickTouchId = null; lookTouchId = null;
        isMouseHeld = false;
        try { stopAutoShotSounds(); } catch (e) {}
    }
}

// 🌬️ Air glide update — har frame animate() se.
// Key daba hai to momentum = abhi ki velocity; hawa me key nahi to
// momentum se glide (ahista slow); zameen par momentum khatam.
function updateAirGlide(delta, isMoving, moveVector, moveSpeed) {
    if (isMoving) {
        airVel.copy(moveVector).multiplyScalar(moveSpeed);
    } else if (!canJump) {
        airVel.multiplyScalar(Math.pow(AIR_GLIDE_DECAY, delta));
        camera.position.addScaledVector(airVel, delta);
        if (airVel.lengthSq() < 0.01) airVel.set(0, 0, 0);
    } else {
        airVel.set(0, 0, 0);
    }
}

// 🎯 Hawa me jump direction lock — moveVector ko locked jump direction +
// abhi ki keys ke halke se nudge (AIR_STEER) me badlo. Speed factor deta hai:
// jump ki direction ho to full (1), bina direction ke sirf nudge (AIR_STEER),
// kuch nahi to 0 (seedha upar/neeche, koi horizontal move nahi).
function applyJumpDirectionLock(moveVector, isMoving) {
    const nudge = new THREE.Vector3();
    if (isMoving) nudge.copy(moveVector).multiplyScalar(AIR_STEER);
    moveVector.copy(jumpDir);
    if (nudge.lengthSq() > 0) moveVector.add(nudge);
    if (moveVector.lengthSq() <= 0) return 0;
    moveVector.normalize();
    return jumpDir.lengthSq() > 0 ? 1 : AIR_STEER;
}

// ⚡ DASH — E dabao to tez burst (dashDir me, DASH_SPEED).
// Direction = abhi ki keys (W/A/S/D), koi key nahi to samne (forward).
// Cooldown 1.5s — spam nahi. Zameen + hawa dono me chalta hai.
function tryDash() {
    if (isDeadLocal || isDoingPushups || isInGameGunEditing || myEmote) return false;
    if (performance.now() < dashCooldownUntil) return false;
    dashDir.set(0, 0, 0);
    const _df = new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    const _ds = new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    let _dx = (moveRight ? 1 : 0) - (moveLeft ? 1 : 0);
    let _dz = (moveForward ? 1 : 0) - (moveBackward ? 1 : 0);
    if (isMobile) { _dx += mobileMoveX; _dz += mobileMoveZ; }
    dashDir.addScaledVector(_df, _dz);
    dashDir.addScaledVector(_ds, _dx);
    if (dashDir.lengthSq() <= 0) dashDir.copy(_df); // koi key nahi — samne dash.
    dashDir.normalize();
    dashUntil = performance.now() + DASH_DURATION_MS;
    dashCooldownUntil = performance.now() + DASH_COOLDOWN_MS;
    return true;
}

function performJump() {
    if (isDeadLocal || !gameStarted) return false;
    if (isDoingPushups) return false; // Pushups me jump nahi (zameen par lete ho).
    // 🎯 Jump direction lock — jump ke waqt jo keys dabi hain, wahi direction
    // (world space). Bina key ke jump = seedha upar; hawa me keys sirf halka sa.
    // W = agy, A = left, D = right, S = peeche; koi key nahi = vertical only.
    jumpDir.set(0, 0, 0);
    {
        const _jf = new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
        const _js = new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
        let _jx = (moveRight ? 1 : 0) - (moveLeft ? 1 : 0);
        let _jz = (moveForward ? 1 : 0) - (moveBackward ? 1 : 0);
        if (isMobile) { _jx += mobileMoveX; _jz += mobileMoveZ; }
        jumpDir.addScaledVector(_jf, _jz);
        jumpDir.addScaledVector(_js, _jx);
        if (jumpDir.lengthSq() > 0) jumpDir.normalize();
    }
    // 🚀 BHOP LAUNCH — pehle NORMAL jump karo, land karo, phir Shift dabao +
    // choro + Space → forward launch (moon jump nahi, upar nahi).
    // Standstill par launch nahi (pehle jump zaroori hai). W/A/S/D daba ho
    // to launch us direction me bht agy le jata hai (800ms tak speed 3.0x —
    // physics force). Repeat karo, chain banta hai.
    // Shift release + Space ek saath dabao to event order se farq nahi
    // parta: Space pehle aaye to Shift abhi daba hua hota hai (isCrouching,
    // aur arm abhi ka hai), Shift pehle chhute to bhopJumpUntil window khuli hoti hai.
    if (canJump && bhopTapArmed && (performance.now() <= bhopJumpUntil || (isCrouching && performance.now() - bhopArmTime <= BHOP_JUMP_WINDOW_MS))) {
        // 🚀 Forward launch — normal jump (upar, 9.5) + strong forward push.
        // Moon jump (14, upar) nahi lagta; W daba ho to bht agy jao.
        velocity.y = JUMP_VELOCITY;
        bhopTapArmed = false;
        bhopJumpUntil = 0;
        canJump = false;
        // 🚀 Directional launch — W/A/S/D ke hisab se agy/peeche/left/right.
        bhopBoostUntil = performance.now() + BHOP_BOOST_MS;
        playSound('jump');
        try { showGameNotification('🚀 LAUNCH!'); } catch (e) {}
        return true;
    }
    if (!canJump || isCrouching) return false;
    // Normal jump — thodi si unchi (1.67m). Height = v²/2g, gravity 28.7
    // hai, is liye v = 9.8 se height ~1.67 block banti hai (pehle 1.57 thi).
    bhopTapArmed = false;
    bhopJumpUntil = 0;
    velocity.y = JUMP_VELOCITY;
    canJump = false;
    playSound('jump');
    return true;
}

// 💪 PUSHUPS — P dabaye rakho to pushups + gun gayab; P choro to gun
// wapis + banda khada. Gun ki visibility currentWeapon se wapis aati hai.
function setPushups(on) {
    if (!gameStarted || isDeadLocal) on = false;
    if (on && myEmote) stopEmote(); // 😂 Pushups shuru to emote band.
    if (on === isDoingPushups) return;
    isDoingPushups = on;
    if (on && isScoped) setScope(false); // 🔭 Pushups shuru to scope band karo.
    if (gun) gun.visible = !on && currentWeapon === 1;
    if (pistol) pistol.visible = !on && currentWeapon === 2;
    if (knife) knife.visible = !on && currentWeapon === 3;
}

// 📋 TAB SCOREBOARD — Tab dabaye rakho to panel: naam, ID, score.
// Parkour map me bas score + best time (kill/death nahi).
let tabScoreboardOpen = false;
function renderTabScoreboard() {
    if (typeof document === 'undefined') return;
    let el = document.getElementById('tab-scoreboard');
    if (!el) {
        el = document.createElement('div');
        el.id = 'tab-scoreboard';
        el.style.cssText = 'position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);width:min(640px,92vw);max-height:80vh;overflow-y:auto;background:rgba(5,13,40,0.95);border:2px solid #ffd700;border-radius:14px;padding:18px;color:#fff;font-family:monospace;z-index:99998;pointer-events:none;';
        document.body.appendChild(el);
    }
    const rows = [{
        name: playerName || 'Player', playerId: getMyPlayerId(), score: matchPendingCoins,
        kills: matchKills, deaths: matchDeaths, bestMs: parkourBestMs, me: true
    }];
    Object.keys(otherPlayers).forEach((id) => {
        const p = otherPlayers[id];
        if (!p || p.inGame === false) return;
        rows.push({ name: p.name || 'Player', playerId: p.playerId || '', score: p.score || 0, kills: p.kills || 0, deaths: p.deaths || 0, bestMs: p.parkourBestMs || 0, me: false });
    });
    rows.sort((a, b) => (b.score - a.score) || ((a.bestMs || 9999999) - (b.bestMs || 9999999)));
    const esc = (s) => String(s || '').replace(/[<>&"]/g, '');
    const head = isParkourMap
        ? '<div style="display:grid;grid-template-columns:52px 1fr 110px 110px 130px;gap:8px;padding:8px 10px;font-size:12px;font-weight:900;color:#ffd700;text-align:center;"><div>#</div><div style="text-align:left;">PLAYER</div><div>ID</div><div>⭐ SCORE</div><div>🏆 BEST TIME</div></div>'
        : '<div style="display:grid;grid-template-columns:52px 1fr 110px 110px 80px 80px;gap:8px;padding:8px 10px;font-size:12px;font-weight:900;color:#ffd700;text-align:center;"><div>#</div><div style="text-align:left;">PLAYER</div><div>ID</div><div>⭐ SCORE</div><div>KILLS</div><div>DEATHS</div></div>';
    const body = rows.map((r, i) => {
        const bg = r.me ? 'background:rgba(255,215,0,0.16);border:1px solid #ffd700;' : 'background:rgba(255,255,255,0.05);border:1px solid #333;';
        const cells = isParkourMap
            ? `<div>${i + 1}</div><div style="text-align:left;font-weight:900;">${esc(r.name)}${r.me ? ' (YOU)' : ''}</div><div style="color:#ffd700;">#${esc(r.playerId) || '??????'}</div><div>${r.score}</div><div style="color:#00ffcc;">${r.bestMs ? formatParkourTime(r.bestMs) : '—'}</div>`
            : `<div>${i + 1}</div><div style="text-align:left;font-weight:900;">${esc(r.name)}${r.me ? ' (YOU)' : ''}</div><div style="color:#ffd700;">#${esc(r.playerId) || '??????'}</div><div>${r.score}</div><div style="color:#00ff66;">${r.kills}</div><div style="color:#ff6666;">${r.deaths}</div>`;
        const cols = isParkourMap ? '52px 1fr 110px 110px 130px' : '52px 1fr 110px 110px 80px 80px';
        return `<div style="display:grid;grid-template-columns:${cols};gap:8px;align-items:center;padding:9px 10px;margin-top:6px;border-radius:8px;font-size:14px;text-align:center;${bg}">${cells}</div>`;
    }).join('');
    el.innerHTML = `<div style="text-align:center;font-size:22px;font-weight:900;color:#ffd700;">${isParkourMap ? '🏃 PARKOUR' : '📋 SCOREBOARD'}</div>` + head + body;
    el.style.display = 'block';
}
function hideTabScoreboard() {
    tabScoreboardOpen = false;
    try { const el = document.getElementById('tab-scoreboard'); if (el) el.style.display = 'none'; } catch (e) {}
}

function onKeyDown(e) {
    // 🏠 Lobby me G = ANYMAYS panel hide/show (sirf mod Gmail ke liye).
    // Input me type karte hue G dabao to 'g' type ho, panel na khule.
    if (!gameStarted && e.code === 'KeyG') {
        const ae = document.activeElement;
        if (ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.isContentEditable)) return;
        toggleLobbyCard();
        return;
    }
    if (!gameStarted) return;
    const _chatInput = document.getElementById('chat-input');
    if (_chatInput && document.activeElement === _chatInput) return;
    // 📋 Tab dabaye rakho — scoreboard panel.
    if (e.code === 'Tab') {
        e.preventDefault();
        if (!tabScoreboardOpen) { tabScoreboardOpen = true; renderTabScoreboard(); }
        return;
    }

    // 👁️ Preview/playtest me P = wapas editor (pushups nahi).
    // Editor me P = preview on. Dono ek hi jagah (isEditorMode check se pehle).
    if (e.code === 'KeyP' && (isEditorMode || editorPreview)) { toggleEditorPreview(); return; }
    // 🧱 MAP EDITOR mode — alag keys: WASD move, Space jump, 1-9 block select.
    // Game wale keys (P/E/G, weapon switch, chat) editor me nahi chalte.
    if (isEditorMode) {
        // Items panel khula ho to sirf O (band) chale — WASD/block select band.
        if (editorItemsOpen && e.code !== 'KeyO') return;
        // Shift+1-9 = slots 9-17 (doosri row); 1-9 = slots 0-8 (pehli row).
        const digitSlot = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Digit5: 4, Digit6: 5, Digit7: 6, Digit8: 7, Digit9: 8, Numpad1: 0, Numpad2: 1, Numpad3: 2, Numpad4: 3, Numpad5: 4, Numpad6: 5, Numpad7: 6, Numpad8: 7, Numpad9: 8 };
        if (e.code in digitSlot) {
            const slot = digitSlot[e.code] + (e.shiftKey ? 9 : 0);
            if (slot < EDITOR_BLOCKS.length) editorSelectBlock(slot);
            return;
        }
        switch (e.code) {
            case 'KeyW': moveForward = true; break;
            case 'KeyS': moveBackward = true; break;
            case 'KeyA': moveLeft = true; break;
            case 'KeyD': moveRight = true; break;
            case 'KeyF': toggleEditorFly(); break; // ✈️ Fly on/off.
            case 'KeyO': toggleEditorItems(); break; // 🧱 Blocks & Items panel.
            case 'ShiftLeft': case 'ShiftRight':
                if (editorFlying) editorFlyDown = true; // ✈️ Fly: neeche.
                break;
            case 'Space':
                if (editorFlying) editorFlyUp = true; // ✈️ Fly: upar.
                else editorJump();
                e.preventDefault();
                break;
        }
        return;
    }

    if (e.code === 'KeyT' || e.code === 'Enter') {
        const chatContainer = document.getElementById('chat-container');
        const chatInputWrapper = document.getElementById('chat-input-wrapper');
        const chatInput = document.getElementById('chat-input');
        if (chatInputWrapper && chatInput && document.activeElement !== chatInput) {
            e.preventDefault();
            // Agar fade chal raha ho to roko — chat poori tarah dikhao.
            if (chatHideTimer) { clearTimeout(chatHideTimer); chatHideTimer = null; }
            if (chatContainer) { chatContainer.style.opacity = '1'; chatContainer.style.display = 'flex'; }
            chatInputWrapper.style.display = 'flex';
            chatInput.focus();
            document.exitPointerLock();
            return;
        }
    }

    if (e.code === 'KeyG' && gameStarted && !isDeadLocal) {
        if (isInGameGunEditing) closeInGameGunEditor(); else openInGameGunEditor();
        return;
    }

    // 🔫 Weapon switch — 1 = Rifle, 2 = Pistol, 3 = Knife.
    if (!isInGameGunEditing) {
        if (e.code === 'Digit1' || e.code === 'Numpad1') { switchWeapon(1); return; }
        if (e.code === 'Digit2' || e.code === 'Numpad2') { switchWeapon(2); return; }
        if (e.code === 'Digit3' || e.code === 'Numpad3') { switchWeapon(3); return; }
    }

    // 🏃 Parkour keys — R = reset (start + time 0), Q = checkpoint par wapis.
    if (isParkourMap && !isDeadLocal && !isInGameGunEditing) {
        if (e.code === 'KeyR') { parkourResetRun(); return; }
        if (e.code === 'KeyQ') { parkourGoCheckpoint(); return; }
    }

    // 😂 Emotes — 4 = Dance (dobara 4 = ruko), 5 = Laugh (2.5s).
    if (!isInGameGunEditing) {
        if (e.code === 'Digit4' || e.code === 'Numpad4') { startEmote('dance'); return; }
        if (e.code === 'Digit5' || e.code === 'Numpad5') { startEmote('laugh'); return; }
    }

    // 😂 Emote chal raha ho to WASD/Space se band ho jaye (chalo to dance ruke).
    if (myEmote && (e.code === 'KeyW' || e.code === 'KeyA' || e.code === 'KeyS' || e.code === 'KeyD' || e.code === 'Space')) stopEmote();
    switch (e.code) {
        case 'KeyW': moveForward = true; break;
        case 'KeyS': moveBackward = true; break;
        case 'KeyA': moveLeft = true; break;
        case 'KeyD': moveRight = true; break;
        case 'KeyP': setPushups(true); break; // 💪 Pushups (dabaye rakho).
        case 'KeyE': tryDash(); break; // ⚡ Dash (E se tez burst).
        case 'ShiftLeft': case 'ShiftRight':
            isCrouching = true;
            // 🌙 Bhop tap arm — land karne ke foran baad (300ms) Shift
            // dabao to launch ke liye ready. Der se dabao to sirf crouch.
            if (canJump && performance.now() <= bhopLandUntil && gameStarted && !isDeadLocal) { bhopTapArmed = true; bhopArmTime = performance.now(); }
            break;
        case 'Space': performJump(); break;
    }
}

function onKeyUp(e) {
    if (e.code === 'Tab') { hideTabScoreboard(); return; }
    if (!gameStarted) return;
    const _chatInput = document.getElementById('chat-input');
    if (_chatInput && document.activeElement === _chatInput) return;
    // ✈️ Fly: Space/Shift chhoro to upar/neeche ruk jao.
    if (isEditorMode) {
        if (e.code === 'Space') editorFlyUp = false;
        if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') editorFlyDown = false;
    }
    switch (e.code) {
        case 'KeyW': moveForward = false; break;
        case 'KeyS': moveBackward = false; break;
        case 'KeyA': moveLeft = false; break;
        case 'KeyD': moveRight = false; break;
        case 'KeyP': setPushups(false); break; // 💪 Pushups choro — gun wapis.
        case 'ShiftLeft': case 'ShiftRight':
            // 🧍 Khade hone se pehle headroom check — upar block ho to
            // baithe hi raho (warna sar block ke andar ghus jata hai).
            // Shift hold karke low ceiling ke neeche gaye ho to yahin
            // se khade hone par sar andar jata hai — is liye pehle bahar niklo.
            if (isCustomMapGame && camera) {
                const _fy = camera.position.y - playerHeight;
                if (!editorCanStand(camera.position.x, camera.position.z, _fy)) {
                    // Khade nahi ho sakte — crouch hi raho, bhop window bhi na kholo.
                    break;
                }
            }
            isCrouching = false;
            // 🌙 Shift chora (tap complete) — ab 250ms me jump dabao
            // to launch hoga. Isi liye "release right after pressing to jump".
            if (bhopTapArmed && canJump && gameStarted) bhopJumpUntil = performance.now() + BHOP_JUMP_WINDOW_MS;
            break;
    }
}

// 🎯 Damage rules — sirf VITA (sniper) ka headshot 1-hit kill (100).
// Baaki sab (AR-9, Pistol, Revolver, Knife) ka headshot bhi 2-hit (50);
// body har gun se 2-hit (50). (Sniper ke ilawa headshot 1 time me kill nahi.)
function getShotDamage(part) {
    if (isParkourMap) return 0; // 🏃 Parkour me damage 0 — koi nahi marega.
    const isSniperHeadshot = part === 'head' && currentWeapon === 1 && equippedGun1 === 'vita';
    return isSniperHeadshot ? 100 : 50;
}

function shoot(e) {
    if (!isLocked || e.button !== 0 || isDeadLocal || !gameStarted) return;
    if (isInGameGunEditing) return;
    if (isDoingPushups) return; // 💪 Pushups me fire nahi (gun gayab hai).
    if (matchResultsOpen) return; // 🏁 Results panel khula ho to fire nahi.
    if (myEmote) { stopEmote(); return; } // 😂 Emote me pehla click dance/laugh band kare, goli nahi.
    // 🎯 ACCURACY — har goli/swing ek shot, har lagne wala hit ek hit.
    // (Match end par accuracy = hits / shots. Knife swing bhi ek shot hai.)
    matchShots++;
    // EDITOR SIRF G SE: bande par fire karne se editor KABHI nahi khulega.
    // Click hamesha goli hi hai — gun click wala rasta poora hata diya
    // hai, kyunki wo fire karte waqt panel khol deta tha aur banda
    // marta hi nahi tha. Panel kholne ke liye sirf G dabao.

    // 🔪 Knife — melee: chhuri ghumao, paas wala banda mare (2.2m range).
    // Knife par KOI bullet sound nahi aata (sirf swing, khamosh).
    if (currentWeapon === 3) {
        knifeSwing = 1;
        if (isParkourMap) return; // 🏃 Parkour — knife ghumegi, damage 0.
        scene.updateMatrixWorld(true);
        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
        raycaster.far = 2.2;
        const intersects = raycaster.intersectObjects(targets, true);
        if (intersects.length > 0) {
            const hitMesh = intersects[0].object;
            if (hitMesh.userData && hitMesh.userData.id) {
                const targetId = hitMesh.userData.id;
                const part = hitMesh.userData.bodyPart;
                let damage = getShotDamage(part); // 🔪 Knife: head bhi 2-hit (50).
                matchHits++; // 🎯 Accuracy — chhuri lagi.
                triggerHitMarker(part === 'head');
                playSound('hit');
                spawnBloodSplatter(intersects[0].point);
                if (isBotId(targetId)) { botTakeDamage(targetId, damage, part === 'head', intersects[0].point); } else { socket.emit('playerHit', { targetId, damage, isHeadshot: part === 'head', x: intersects[0].point.x, y: intersects[0].point.y, z: intersects[0].point.z }); }
            }
        }
        return;
    }

    // 🔫 AR-9 (weapon 1 + ar9) — har goli ki awaz track hoti hai (100ms
    // par goliyan overlap ho kar AK-47 jaisi lagatar awaz; mouse chorte
    // hi sab band). VITA / pistol / revolver — ek click = ek goli ki
    // awaz. Knife (weapon 3) — upar return ho gaya, yahan awaz nahi aati.
    if (currentWeapon === 1 && equippedGun1 === 'ar9') { playAutoShotSound(); }
    else if (currentWeapon === 1 || currentWeapon === 2) { playSound('shoot'); }
    const flash = currentWeapon === 2 ? pistolMuzzleFlash : muzzleFlash;
    if (flash) { flash.visible = true; setTimeout(() => { flash.visible = false; }, 60); }

    scene.updateMatrixWorld(true);
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
    const intersects = raycaster.intersectObjects(targets, true);

    if (intersects.length > 0) {
        const hitMesh = intersects[0].object;
        if (hitMesh.userData && hitMesh.userData.id) {
            const targetId = hitMesh.userData.id;
            const part = hitMesh.userData.bodyPart;
            let damage = getShotDamage(part); // 🎯 VITA headshot = 100 (1-hit), baaki headshot = 50 (2-hit), body = 50.
            matchHits++; // 🎯 Accuracy — goli lagi.
            triggerHitMarker(part === 'head');
            playSound('hit');
            spawnBloodSplatter(intersects[0].point);
            if (isBotId(targetId)) { botTakeDamage(targetId, damage, part === 'head', intersects[0].point); } else { socket.emit('playerHit', { targetId, damage, isHeadshot: part === 'head', x: intersects[0].point.x, y: intersects[0].point.y, z: intersects[0].point.z }); }
        }
    }
}

// 🔫 VIEWMODEL BOB — chalte waqt gun upar/neeche + halki side sway.
// Sirf apni screen par (first-person viewmodel = camera ki child);
// dusre players ki gun nahi hilti (wo inGameGunGroups me hain, wahan
// bob nahi lagta). Khade ho to bob smooth 0 ho jata hai (snap nahi).
function updateViewmodelBob(delta, isMoving, isCrouching) {
    const bobTarget = (isMoving && !isDoingPushups) ? 1 : 0;
    viewBobAmount = THREE.MathUtils.lerp(viewBobAmount, bobTarget, delta * 8);
    if (isMoving && !isDoingPushups) {
        viewBobPhase += delta * bobFrequency * (isCrouching ? 0.6 : 1);
    }
    const viewBobY = Math.sin(viewBobPhase * 2) * bobAmplitude * viewBobAmount;
    const viewBobX = Math.cos(viewBobPhase) * bobAmplitude * 0.6 * viewBobAmount;
    if (gun) { gun.position.y = viewBobY; gun.position.x = viewBobX; }
    if (pistol) { pistol.position.y = viewBobY; pistol.position.x = viewBobX; }
    if (knife) { knife.position.y = viewBobY; knife.position.x = viewBobX; }
    // 📷 CAMERA BOB — screen bhi gun ke saath hile (head bob). Sirf zameen
    // par chalte waqt (canJump = grounded); hawa me / pushups me nahi.
    // viewBobPhase hi use hota hai taake gun aur screen sync me hilen.
    const camTarget = (isMoving && !isDoingPushups && canJump) ? 1 : 0;
    camBobAmount = THREE.MathUtils.lerp(camBobAmount, camTarget, delta * 8);
}

// 🧱 MAP EDITOR — Minecraft-style creative mode (EDITOR button se).
// 9x9 block platform (baaki void/sky), place/remove blocks, block
// inventory (hotbar) se map banao. Map localStorage me save hoti hai.
const EDITOR_ORIGIN = { x: 1000, z: 1000 }; // Arena (±250) se door — void.
const EDITOR_SIZE = 9; // 9x9 platform.
const EDITOR_MAX_Y = 1000; // Kitna uncha bana sakte ho (PXM2 — koi limit nahi).
const EDITOR_REACH = 8; // Kitni door tak place/remove kar sakte ho (blocks).
const EDITOR_BLOCKS = [
    { id: 'grass', name: 'Grass Block', icon: '🟩', top: 0x5fae3f, side: 0x7a5a33, bottom: 0x8a5a2b },
    { id: 'dirt', name: 'Dirt', icon: '🟫', color: 0x8a5a2b },
    { id: 'stone', name: 'Stone', icon: '⬜', color: 0x8a8a8a },
    { id: 'cobble', name: 'Cobblestone', icon: '⬛', color: 0x6e6e6e },
    { id: 'planks', name: 'Wood Planks', icon: '🟧', color: 0xc89b5a },
    { id: 'log', name: 'Wood Log', icon: '🟤', color: 0x6b4a2f },
    { id: 'sand', name: 'Sand', icon: '🟨', color: 0xe0d0a0 },
    { id: 'brick', name: 'Brick', icon: '🟥', color: 0xa03a2a },
    { id: 'glass', name: 'Glass', icon: '🔷', color: 0xaad4e6, transparent: true, opacity: 0.55 },
    { id: 'leaves', name: 'Leaves', icon: '🌿', color: 0x2d6a1e },
    { id: 'snow', name: 'Snow Block', icon: '⬜', color: 0xffffff },
    { id: 'gravel', name: 'Gravel', icon: '🪨', color: 0x8a7a6a },
    { id: 'gold', name: 'Gold Block', icon: '🟡', color: 0xffd700 },
    { id: 'diamond', name: 'Diamond Block', icon: '💎', color: 0x4de8e8 },
    { id: 'obsidian', name: 'Obsidian', icon: '🟣', color: 0x1a0a2e },
    { id: 'tnt', name: 'TNT', icon: '🧨', color: 0xcc2200 },
    { id: 'coal', name: 'Coal Ore', icon: '⚫', color: 0x3a3a3a },
    { id: 'iron', name: 'Iron Ore', icon: '🔶', color: 0xd8b8a8 },
    // 🧱 SLABS — aadhe block (0.5 unche), neeche aadha hissa. In par
    // chadhna (auto-step) hota hai, inke upar khade ho sakte ho.
    { id: 'slab_stone', name: 'Stone Slab', icon: '⬜', color: 0x8a8a8a, slab: true },
    { id: 'slab_cobble', name: 'Cobble Slab', icon: '⬛', color: 0x6e6e6e, slab: true },
    { id: 'slab_wood', name: 'Wood Slab', icon: '🟧', color: 0xc89b5a, slab: true },
    { id: 'slab_brick', name: 'Brick Slab', icon: '🟥', color: 0xa03a2a, slab: true },
    { id: 'slab_sand', name: 'Sand Slab', icon: '🟨', color: 0xe0d0a0, slab: true },
    // 🌋 LAVA — solid block, par chhoone se respawn (parkour hazard).
    // Texture procedural (canvas) — real lava jaisi, .webp na bhi ho.
    { id: 'lava', name: 'Lava', icon: '🌋', color: 0xff4500, lava: true },
    // 🎯 ITEMS — solid block NAHI, marker/entity (chala ja sakta hai,
    // zameen nahi). PXM1 me type 24-26 (base36 me fit).
    { id: 'bot', name: 'Bot', icon: '🤖', color: 0x8a8a8a, entity: 'bot' },
    { id: 'finish', name: 'Finish Flag', icon: '🏁', color: 0xffffff, entity: 'finish' },
    { id: 'checkpoint', name: 'Checkpoint Mini Flag', icon: '🚩', color: 0x00cc44, entity: 'checkpoint' },
    // 🔵🔴 TEAM SPAWN SQUARES — jahan blue square wahan blue team spawn,
    // jahan red square wahan red team spawn (Map Editor se place hote hain).
    { id: 'team_blue', name: 'Blue Team Spawn', icon: '🔵', color: 0x2255ff, entity: 'team_blue' },
    { id: 'team_red', name: 'Red Team Spawn', icon: '🔴', color: 0xff2222, entity: 'team_red' }
];
let isEditorMode = false;
let editorGroup = null;
let editorBlocks = new Map(); // "x,y,z" -> { type, mesh }
let editorSelected = 0; // Hotbar slot (0-8).
let editorRaycaster = null;
let editorHighlight = null; // Target block ka wireframe box.
let editorSavedSky = null;
let editorVelY = 0; // Editor gravity (game wale velocity se alag).
let editorCanJump = true;
// ✈️ FLY MODE — editor me udna (build karna asaan). F se on/off,
// Space = upar, Shift = neeche. Gravity band, deewar se takrao on.
let editorFlying = false;
let editorFlyUp = false; // Space dabaye hue (fly).
let editorFlyDown = false; // Shift dabaye hue (fly).
// 👁️ PREVIEW = PLAYTEST — P dabao to editor se REAL GAME me jao (gun haath
// me, real moves, voxel map par — jaise custom map par PLAY kiya ho).
// Dobara P = wapas editor (camera wahi jahan chhora tha).
let editorPreview = false;
let editorSavedCam = null; // Editor camera (playtest se wapas aane ke liye).
// 🧱 BLOCKS & ITEMS panel — O se kholo/band karo (editor me, sare blocks grid).
let editorItemsOpen = false;
function editorBlockKey(x, y, z) { return x + ',' + y + ',' + z; }
function editorBlockDef(id) { return EDITOR_BLOCKS.find((b) => b.id === id) || EDITOR_BLOCKS[0]; }
// Slab hai ya poora block? (slab = aadha block, neeche aadha hissa.)
function editorBlockIsSlab(typeId) { const d = editorBlockDef(typeId); return !!(d && d.slab); }
// 🎯 ITEM hai ya solid block? (bot/finish/checkpoint = entity, solid nahi.)
function editorBlockIsEntity(typeId) { const d = editorBlockDef(typeId); return !!(d && d.entity); }
function editorBlockEntityKind(typeId) { const d = editorBlockDef(typeId); return (d && d.entity) ? d.entity : null; }
// 🌋 LAVA hai ya nahi (solid block, par chhoone se respawn).
function editorBlockIsLava(typeId) { const d = editorBlockDef(typeId); return !!(d && d.lava); }
// Block ki top Y (slab ki top = cell centre, poore block ki top = centre + 0.5).
function editorBlockTopY(cellY, typeId) { return editorBlockIsSlab(typeId) ? cellY : cellY + 0.5; }
function editorMapKey() { return (typeof skinAccountId !== 'undefined' && skinAccountId) ? ('pointerx_editor_map_' + skinAccountId) : 'pointerx_editor_map_v1'; }
// Block ka cell — block integer (bx,by,bz) par centred hai, [bx-0.5, bx+0.5).
function editorCellAt(x, y, z) { return { x: Math.floor(x + 0.5), y: Math.floor(y + 0.5), z: Math.floor(z + 0.5) }; }
function editorGetBlock(x, y, z) { const b = editorBlocks.get(editorBlockKey(x, y, z)); return b ? b.type : null; }
// 🎨 BLOCK TEXTURES — game folder me textures/blocks/<block>-<face>.webp
// (jaise grass-top.webp, grass-left.webp, stone-right.webp).
// File ho to us face par texture lag jati hai, na ho to purana rang
// rehta hai (grass ke liye ground-texture.png, baaki ke liye solid color).
// Face: right, left, top, bottom, front, back
// (BoxGeometry order: +x, -x, +y, -y, +z, -z).
const BLOCK_TEX_FACES = ['right', 'left', 'top', 'bottom', 'front', 'back'];
const blockTexCache = {}; // "<block>-<face>" -> { tex, status, mats: [] }
let blockTexLoadedCount = 0; // Kitni textures load ho gayi (HUD me dikhao).
function getBlockFaceTexture(blockId, face) {
    const key = blockId + '-' + face;
    let ent = blockTexCache[key];
    if (ent) return ent;
    ent = { tex: null, status: 'loading', mats: [] };
    blockTexCache[key] = ent;
    try {
        ent.tex = new THREE.TextureLoader().load('textures/blocks/' + key + '.webp',
            (t) => {
                try { t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; } catch (e) {}
                ent.status = 'ok';
                blockTexLoadedCount++;
                // Texture aa gayi — rang white karo (asli rang dikhe).
                ent.mats.forEach((m) => { try { m.map = ent.tex; m.needsUpdate = true; m.color.setHex(0xffffff); } catch (e) {} });
                try { const el = document.getElementById('editor-tex-count'); if (el) el.textContent = '🎨 Block textures: ' + blockTexLoadedCount + ' loaded'; } catch (e) {}
            },
            undefined,
            () => {
                // File nahi mili — fallback (grass = ground-texture, baaki = solid).
                ent.status = 'fail';
                ent.mats.forEach((m) => { try { applyBlockFaceFallback(m); } catch (e) {} });
            });
    } catch (e) { ent.status = 'fail'; }
    return ent;
}

// 🎨 PROCEDURAL BLOCK TEXTURES — har block ki Minecraft-style pixel
// texture code se banti hai (koi file nahi chahiye). Agar game folder me
// textures/blocks/<block>-<face>.webp ho to wahi chalegi, warna ye.
const proceduralTexCache = {};
function getProceduralBlockTexture(blockId, face) {
    const kind = (face === 'top') ? 'top' : (face === 'bottom') ? 'bottom' : 'side';
    const key = blockId + '-' + kind;
    if (proceduralTexCache[key]) return proceduralTexCache[key];
    let tex = null;
    try {
        const cv = document.createElement('canvas'); cv.width = 16; cv.height = 16;
        const ctx = cv.getContext('2d');
        // Deterministic random (har dafa wahi texture).
        let seed = 7;
        for (let i = 0; i < key.length; i++) seed = (seed * 31 + key.charCodeAt(i)) >>> 0;
        const rnd = () => { seed = (seed * 1103515245 + 12345) >>> 0; return seed / 4294967296; };
        const px = (x, y, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, 1, 1); };
        const noise = (colors) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) px(x, y, colors[Math.floor(rnd() * colors.length)]); };
        const speck = (colors, n) => { for (let i = 0; i < n; i++) px(Math.floor(rnd() * 16), Math.floor(rnd() * 16), colors[Math.floor(rnd() * colors.length)]); };
        const dirt = () => { noise(['#8a5a2b', '#7d5226', '#96652f', '#6f4820']); speck(['#5d3c1a', '#a8743c'], 26); };
        const stone = () => { noise(['#8a8a8a', '#828282', '#939393', '#7a7a7a']); speck(['#6e6e6e', '#9c9c9c'], 18); };
        const cobble = () => {
            noise(['#5c5c5c', '#545454']);
            for (let cy = 0; cy < 4; cy++) for (let cx = 0; cx < 4; cx++) {
                const bx = cx * 4 + (cy % 2), by = cy * 4;
                for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) px((bx + x) % 16, by + y, ['#7d7d7d', '#8c8c8c', '#6e6e6e'][Math.floor(rnd() * 3)]);
                px((bx + 1) % 16, by, '#a3a3a3');
            }
        };
        const planks = () => {
            noise(['#c89b5a', '#bd9050', '#d2a664']);
            for (let y = 3; y < 16; y += 4) for (let x = 0; x < 16; x++) px(x, y, '#8a6a38');
            speck(['#a87f42', '#e0b878'], 22);
            px(2, 1, '#6f5426'); px(13, 5, '#6f5426'); px(2, 9, '#6f5426'); px(13, 13, '#6f5426');
        };
        const sand = () => { noise(['#e0d0a0', '#d9c892', '#e8dab0', '#d2bd84']); speck(['#c4ab72', '#f2e6c0'], 20); };
        const brick = () => {
            noise(['#b8a898', '#aa9a88']);
            for (let row = 0; row < 4; row++) {
                const off = (row % 2) * 4;
                for (let col = 0; col < 3; col++) {
                    const bx = col * 8 + off - 4, by = row * 4;
                    for (let y = 0; y < 3; y++) for (let x = 0; x < 7; x++) {
                        const xx = bx + x; if (xx < 0 || xx > 15) continue;
                        px(xx, by + y, ['#a03a2a', '#96402c', '#aa4632'][Math.floor(rnd() * 3)]);
                    }
                }
            }
        };
        const ore = (spots) => {
            stone();
            for (let i = 0; i < 5; i++) {
                const ox = 1 + Math.floor(rnd() * 13), oy = 1 + Math.floor(rnd() * 13);
                px(ox, oy, spots[0]); px(ox + 1, oy, spots[1]); px(ox, oy + 1, spots[1]); px(ox + 1, oy + 1, spots[0]);
            }
        };
        const gemBlock = (base, light, dark) => {
            noise(base);
            for (let i = 0; i < 16; i++) { px(i, 0, light); px(i, 15, dark); px(0, i, light); px(15, i, dark); }
            for (let i = 3; i < 13; i++) { px(i, 3, light); px(i, 12, dark); px(3, i, light); px(12, i, dark); }
            speck([light, '#ffffff'], 14);
        };
        switch (blockId) {
            case 'grass':
                if (kind === 'top') { noise(['#5fae3f', '#57a238', '#68ba47', '#4f9633']); speck(['#79c957', '#478a2e'], 30); }
                else if (kind === 'bottom') dirt();
                else { dirt(); for (let x = 0; x < 16; x++) { const d = 3 + Math.floor(rnd() * 3); for (let y = 0; y < d; y++) px(x, y, ['#5fae3f', '#57a238', '#68ba47'][Math.floor(rnd() * 3)]); } }
                break;
            case 'dirt': dirt(); break;
            case 'stone': case 'slab_stone': stone(); break;
            case 'cobble': case 'slab_cobble': cobble(); break;
            case 'planks': case 'slab_wood': planks(); break;
            case 'sand': case 'slab_sand': sand(); break;
            case 'brick': case 'slab_brick': brick(); break;
            case 'log':
                if (kind === 'side') {
                    for (let x = 0; x < 16; x++) { const c = ['#6b4a2f', '#5d3f27', '#775233'][x % 3]; for (let y = 0; y < 16; y++) px(x, y, c); }
                    speck(['#4a3018', '#86603a'], 26);
                } else {
                    noise(['#c8a868', '#bfa05e']);
                    for (let r = 7; r > 0; r -= 2) for (let a = 0; a < 40; a++) {
                        const x = Math.round(7.5 + Math.cos(a / 40 * 6.283) * r), y = Math.round(7.5 + Math.sin(a / 40 * 6.283) * r);
                        if (x >= 0 && x < 16 && y >= 0 && y < 16) px(x, y, '#8a6a38');
                    }
                    for (let i = 0; i < 16; i++) { px(i, 0, '#6b4a2f'); px(i, 15, '#6b4a2f'); px(0, i, '#6b4a2f'); px(15, i, '#6b4a2f'); }
                }
                break;
            case 'glass':
                ctx.clearRect(0, 0, 16, 16);
                ctx.fillStyle = 'rgba(200,230,245,0.18)'; ctx.fillRect(0, 0, 16, 16);
                for (let i = 0; i < 16; i++) { px(i, 0, '#dff2fa'); px(i, 15, '#dff2fa'); px(0, i, '#dff2fa'); px(15, i, '#dff2fa'); }
                for (let i = 0; i < 6; i++) { px(3 + i, 10 - i, 'rgba(255,255,255,0.85)'); px(8 + i, 13 - i, 'rgba(255,255,255,0.6)'); }
                break;
            case 'leaves':
                noise(['#2d6a1e', '#275e1a', '#357a24', '#1f4d14']);
                speck(['#0f3008', '#478f30', '#5aa840'], 60);
                break;
            case 'snow':
                noise(['#ffffff', '#f4f8fc', '#eaf2f8']);
                speck(['#dcebf5', '#ffffff'], 16);
                break;
            case 'gravel':
                noise(['#8a7a6a', '#7d6e5e', '#97836e', '#6e5f4f']);
                speck(['#5a4a3a', '#b09a80', '#4a3d30', '#c4b096'], 70);
                break;
            case 'gold': gemBlock(['#f5c518', '#eebb10', '#ffd83a'], '#ffe97a', '#c79400'); break;
            case 'diamond': gemBlock(['#4de8e8', '#3fd8d8', '#62f2f2'], '#b8ffff', '#1fa8a8'); break;
            case 'obsidian':
                noise(['#1a0a2e', '#150826', '#201038', '#10061e']);
                speck(['#3a1a5e', '#4d2480', '#2a1248'], 34);
                break;
            case 'tnt':
                if (kind === 'top' || kind === 'bottom') {
                    noise(['#cc2200', '#b81e00', '#d92c08']);
                    for (let i = 4; i < 12; i++) for (let j = 4; j < 12; j++) px(i, j, '#2a2a2a');
                    for (let i = 6; i < 10; i++) for (let j = 6; j < 10; j++) px(i, j, '#555555');
                } else {
                    noise(['#cc2200', '#b81e00', '#d92c08']);
                    for (let y = 5; y < 11; y++) for (let x = 0; x < 16; x++) px(x, y, '#f2e8d8');
                    // "TNT" kaale akshar (pixel font).
                    const glyphs = { T: ['111', '010', '010', '010', '010'], N: ['101', '111', '111', '101', '101'] };
                    const draw = (g, ox) => { for (let y = 0; y < 5; y++) for (let x = 0; x < 3; x++) if (g[y][x] === '1') px(ox + x, 6 + y, '#1a1a1a'); };
                    draw(glyphs.T, 1); draw(glyphs.N, 6); draw(glyphs.T, 11);
                    speck(['#7a1400'], 10);
                }
                break;
            case 'coal': ore(['#161616', '#2e2e2e']); break;
            case 'iron': ore(['#d8a888', '#c08a68']); break;
            case 'lava': {
                noise(['#cc3300', '#b82a00', '#e04400']);
                speck(['#ff8800', '#ffaa00', '#ffdd00', '#7a1500'], 90);
                break;
            }
            case 'bot':
                noise(['#8a8a8a', '#7d7d7d']);
                for (let i = 0; i < 16; i++) { px(i, 0, '#555555'); px(i, 15, '#555555'); px(0, i, '#555555'); px(15, i, '#555555'); }
                for (let y = 5; y < 8; y++) for (let x = 3; x < 6; x++) px(x, y, '#00e5ff');
                for (let y = 5; y < 8; y++) for (let x = 10; x < 13; x++) px(x, y, '#00e5ff');
                for (let x = 5; x < 11; x++) px(x, 12, '#333333');
                break;
            case 'finish':
                for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) px(x, y, ((x >> 2) + (y >> 2)) % 2 ? '#111111' : '#ffffff');
                break;
            case 'checkpoint':
                noise(['#00cc44', '#00b83c', '#14d855']);
                for (let i = 0; i < 16; i++) { px(i, 0, '#ffffff'); px(i, 15, '#ffffff'); px(0, i, '#ffffff'); px(15, i, '#ffffff'); }
                for (let y = 4; y < 12; y++) px(7, y, '#ffffff');
                for (let y = 4; y < 8; y++) for (let x = 8; x < 12; x++) px(x, y, '#ffffff');
                break;
            default:
                noise(['#999999', '#8a8a8a', '#a3a3a3']);
        }
        tex = new THREE.CanvasTexture(cv);
        try { tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false; } catch (e) {}
    } catch (e) { tex = null; }
    proceduralTexCache[key] = tex;
    return tex;
}

// .webp nahi mili — procedural pixel texture lagao (har block ki apni),
// lava par glow bhi. Texture bhi na bane to solid rang.
function applyBlockFaceFallback(mat) {
    if (mat.userData.isLava) {
        const ltex = getLavaTexture();
        if (ltex) { mat.map = ltex; try { mat.color.setHex(0xffffff); } catch (e) {} }
        try { mat.emissive = new THREE.Color(0xff4400); mat.emissiveIntensity = 0.55; } catch (e) {}
        mat.needsUpdate = true; return;
    }
    const ptex = getProceduralBlockTexture(mat.userData.blockId || 'stone', mat.userData.face || 'front');
    if (ptex) { mat.map = ptex; try { mat.color.setHex(0xffffff); } catch (e) {} mat.needsUpdate = true; return; }
    mat.map = null;
    try { mat.color.setHex(mat.userData.fallbackColor || 0xffffff); } catch (e) {}
    mat.needsUpdate = true;
}
function editorBlockFaceMaterial(def, face, fallbackColor) {
    const mat = new THREE.MeshStandardMaterial({
        color: fallbackColor, roughness: 1,
        transparent: !!def.transparent,
        opacity: (typeof def.opacity === 'number' ? def.opacity : 1)
    });
    if (!mat.userData) mat.userData = {};
    mat.userData.fallbackColor = fallbackColor;
    mat.userData.blockId = def.id;
    mat.userData.face = face;
    mat.userData.isGrass = (def.id === 'grass');
    mat.userData.isLava = (def.id === 'lava');
    const ent = getBlockFaceTexture(def.id, face);
    if (ent.status === 'ok') {
        mat.map = ent.tex;
        try { mat.color.setHex(0xffffff); } catch (e) {}
        ent.mats.push(mat);
    } else if (ent.status === 'fail') {
        applyBlockFaceFallback(mat);
    } else {
        // Webp load ho rahi hai — tab tak procedural texture dikhao.
        applyBlockFaceFallback(mat);
        ent.mats.push(mat);
    }
    return mat;
}
// ⚡ Materials per TYPE cache karo (har block ke liye naye 6 materials
// na banao — 854 blocks = 5124 materials = memory + lag. Ek type ke
// saare blocks wahi 6 materials share karte hain; texture load hote hi
// sab ek saath update hote hain (ent.mats).
const editorBlockMaterialCache = {};
function editorBlockMaterial(def) {
    if (editorBlockMaterialCache[def.id]) return editorBlockMaterialCache[def.id];
    // Har face ki apni texture (ho to), warna fallback. BoxGeometry order:
    // right(+x), left(-x), top(+y), bottom(-y), front(+z), back(-z).
    const faceColors = (def.id === 'grass')
        ? [def.side, def.side, def.top, def.bottom, def.side, def.side]
        : [def.color, def.color, def.color, def.color, def.color, def.color];
    const mats = [];
    for (let i = 0; i < 6; i++) {
        mats.push(editorBlockFaceMaterial(def, BLOCK_TEX_FACES[i], faceColors[i]));
    }
    editorBlockMaterialCache[def.id] = mats;
    return mats;
}
// 🌋 LAVA TEXTURE — procedural (canvas), real lava jaisi (orange/red/
// yellow blobs + dark crust). .webp na ho to yehi lagti hai. Ek dafa
// banao, sab lava blocks share karte hain.
let editorLavaTexture = null;
function getLavaTexture() {
    if (editorLavaTexture) return editorLavaTexture;
    try {
        const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64;
        const ctx = cv.getContext('2d');
        ctx.fillStyle = '#7a1500'; ctx.fillRect(0, 0, 64, 64);
        const blobs = ['#ffdd00', '#ff8800', '#ff4400', '#ff6600', '#cc2200', '#ffaa00'];
        for (let i = 0; i < 90; i++) {
            const x = Math.random() * 64, y = Math.random() * 64, r = 2 + Math.random() * 7;
            ctx.fillStyle = blobs[Math.floor(Math.random() * blobs.length)];
            ctx.globalAlpha = 0.55 + Math.random() * 0.45;
            ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
        }
        // Dark crust (thanda lava) — kuch kaale patches.
        ctx.globalAlpha = 0.5;
        for (let i = 0; i < 24; i++) {
            const x = Math.random() * 64, y = Math.random() * 64, r = 2 + Math.random() * 5;
            ctx.fillStyle = '#3a0a00';
            ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalAlpha = 1;
        const tex = new THREE.CanvasTexture(cv);
        try { tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter; } catch (e) {}
        editorLavaTexture = tex;
        return tex;
    } catch (e) { return null; }
}
// 🏁 CHECKER TEXTURE — finish flag ke liye (black/white squares).
let editorCheckerTexture = null;
function getCheckerTexture() {
    if (editorCheckerTexture) return editorCheckerTexture;
    try {
        const cv = document.createElement('canvas'); cv.width = 16; cv.height = 16;
        const ctx = cv.getContext('2d');
        for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
            ctx.fillStyle = ((x + y) % 2 === 0) ? '#ffffff' : '#111111';
            ctx.fillRect(x * 2, y * 2, 2, 2);
        }
        const tex = new THREE.CanvasTexture(cv);
        try { tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter; } catch (e) {}
        editorCheckerTexture = tex;
        return tex;
    } catch (e) { return null; }
}
// 🌿 Ground texture (ground-texture.png — arena floor wali) — grass block
// par HAR side se. Ek dafa load karo, sab grass blocks share karte hain.
// File na mile to solid green fallback (upar wala code).
let editorGroundTexture = null;
function getEditorGroundTexture() {
    if (editorGroundTexture) return editorGroundTexture;
    try {
        const tex = new THREE.TextureLoader().load('ground-texture.png', (t) => {
            try { t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; } catch (e) {}
        });
        editorGroundTexture = tex;
        return tex;
    } catch (e) { return null; }
}
// ⚡ PERFORMANCE — INSTANCED BLOCKS (lag fix).
// Har block ek alag Mesh hota tha (854 blocks = 854x6 = 5124 draw calls +
// shadows = game shatter/lag). Ab har block TYPE ka EK InstancedMesh hai
// (saare grass blocks ek draw call me, saare stone ek me...). 854 blocks
// = ~9 types x 6 faces = ~54 draw calls. Editor + game dono tez.
// editorInstanced: typeId -> { inst, positions: [{x,y,z}, ...] }.
// positions ka order = instance index (raycast instanceId -> position).
let editorInstanced = new Map();
function editorInstancedRebuild(typeId) {
    const rec = editorInstanced.get(typeId);
    if (!rec) return;
    try {
        if (rec.inst && editorGroup) editorGroup.remove(rec.inst);
        if (rec.inst && rec.inst.dispose) rec.inst.dispose();
    } catch (e) {}
    const def = editorBlockDef(typeId);
    const list = rec.positions;
    if (!list.length) { editorInstanced.delete(typeId); return; }
    try {
        const h = def.slab ? 0.5 : 1;
        const geo = new THREE.BoxGeometry(1, h, 1);
        const inst = new THREE.InstancedMesh(geo, editorBlockMaterial(def), list.length);
        const m4 = new THREE.Matrix4();
        for (let i = 0; i < list.length; i++) {
            const pp = list[i];
            // Slab = cell ke neeche aadha (y-0.25), poora block = centre (y).
            m4.makeTranslation(pp.x, def.slab ? pp.y - 0.25 : pp.y, pp.z);
            inst.setMatrixAt(i, m4);
        }
        try { if (inst.instanceMatrix) inst.instanceMatrix.needsUpdate = true; } catch (e) {}
        inst.castShadow = true;
        inst.receiveShadow = true;
        // ⚠️ Frustum culling band — instances map par door (1000,1000) hain,
        // mesh ka centre origin par hai; culling on ho to camera ghumate hi
        // poora block type gayab ho jata tha (pura map nahi dikhta tha).
        inst.frustumCulled = false;
        inst.userData.editorBlock = true;
        inst.userData.blockType = typeId;
        if (editorGroup) editorGroup.add(inst);
        rec.inst = inst;
    } catch (e) { rec.inst = null; }
}
// Bulk load (map load karte waqt) — har block par rebuild na karo,
// sab positions pehle jama karo, phir ek dafa rebuild karo.
let editorInstancedBatching = false;
function editorInstancedAdd(typeId, x, y, z) {
    let rec = editorInstanced.get(typeId);
    if (!rec) { rec = { inst: null, positions: [] }; editorInstanced.set(typeId, rec); }
    rec.positions.push({ x, y, z });
    if (!editorInstancedBatching) editorInstancedRebuild(typeId);
}
function editorInstancedRebuildAll() {
    try { editorInstanced.forEach((rec, typeId) => editorInstancedRebuild(typeId)); } catch (e) {}
}
function editorInstancedRemove(typeId, x, y, z) {
    const rec = editorInstanced.get(typeId);
    if (!rec) return;
    const idx = rec.positions.findIndex((pp) => pp.x === x && pp.y === y && pp.z === z);
    if (idx < 0) return;
    rec.positions.splice(idx, 1);
    editorInstancedRebuild(typeId);
}
function editorInstancedClear() {
    try {
        editorInstanced.forEach((rec) => {
            try { if (rec.inst && editorGroup) editorGroup.remove(rec.inst); } catch (e) {}
            try { if (rec.inst && rec.inst.dispose) rec.inst.dispose(); } catch (e) {}
        });
    } catch (e) {}
    editorInstanced.clear();
}
// 🎯 ENTITY MESH — bot / finish flag / checkpoint flag (solid box nahi).
// Group ki base cell ke neeche (y-0.5) par — block ke upar khada dikhe.
// Har child par userData (bx/by/bz) taake raycast/remove kaam kare.
function editorCreateEntityMesh(kind, x, y, z) {
    const g = new THREE.Group();
    const baseY = y - 0.5; // Cell ke neeche (jis block par khada hai uski top).
    try {
        const M = (w, h, d, color) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color, roughness: 0.9 }));
        if (kind === 'bot') {
            // 🤖 Chhota banda (body + head + legs + gun).
            const body = M(0.6, 0.9, 0.35, 0x3a3a3a); body.position.set(0, 0.95, 0);
            const head = M(0.45, 0.45, 0.45, 0xd8a070); head.position.set(0, 1.65, 0);
            const legL = M(0.22, 0.5, 0.25, 0x222233); legL.position.set(-0.16, 0.25, 0);
            const legR = M(0.22, 0.5, 0.25, 0x222233); legR.position.set(0.16, 0.25, 0);
            const gunM = M(0.1, 0.12, 0.7, 0x111111); gunM.position.set(0.2, 1.05, 0.3);
            g.add(body); g.add(head); g.add(legL); g.add(legR); g.add(gunM);
        } else if (kind === 'team_blue' || kind === 'team_red') {
            // 🔵🔴 Team spawn square — zameen par flat rang wala pad.
            const col = kind === 'team_blue' ? 0x2255ff : 0xff2222;
            const light = kind === 'team_blue' ? 0x77aaff : 0xff7777;
            const pad = new THREE.Mesh(new THREE.BoxGeometry(1, 0.08, 1),
                new THREE.MeshStandardMaterial({ color: col, roughness: 0.7, emissive: col, emissiveIntensity: 0.35 }));
            pad.position.set(0, 0.04, 0);
            const inner = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.1, 0.6),
                new THREE.MeshStandardMaterial({ color: light, roughness: 0.7, emissive: light, emissiveIntensity: 0.35 }));
            inner.position.set(0, 0.05, 0);
            g.add(pad); g.add(inner);
        } else {
            // 🚩🏁 Mini flag — chhoti pole + chhota jhanda
            // (finish = checkered, checkpoint = green).
            const pole = M(0.06, 1.4, 0.06, 0x555555); pole.position.set(0, 0.7, 0);
            g.add(pole);
            const flagMat = (kind === 'finish')
                ? new THREE.MeshStandardMaterial({ map: getCheckerTexture(), side: THREE.DoubleSide, roughness: 0.9 })
                : new THREE.MeshStandardMaterial({ color: 0x00cc44, side: THREE.DoubleSide, roughness: 0.9 });
            const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.38), flagMat);
            flag.position.set(0.33, 1.18, 0);
            g.add(flag);
        }
    } catch (e) { return null; }
    g.position.set(x, baseY, z);
    g.userData.editorBlock = true;
    g.userData.bx = x; g.userData.by = y; g.userData.bz = z;
    g.traverse((c) => {
        if (c.isMesh) {
            c.castShadow = true; c.receiveShadow = true;
            if (!c.userData) c.userData = {};
            c.userData.editorBlock = true;
            c.userData.bx = x; c.userData.by = y; c.userData.bz = z;
        }
    });
    return g;
}
function editorAddBlock(x, y, z, typeId, save) {
    if (!editorGroup || !scene) return false;
    const key = editorBlockKey(x, y, z);
    if (editorBlocks.has(key)) return false;
    if (y < 0 || y > EDITOR_MAX_Y) return false;
    const def = editorBlockDef(typeId);
    let mesh = null;
    try {
        // 🎯 Entity (bot/flag) — solid box nahi, marker group (alag mesh).
        if (def.entity) {
            mesh = editorCreateEntityMesh(def.entity, x, y, z);
            if (!mesh) return false;
            editorGroup.add(mesh);
        } else {
            // ⚡ Solid block — InstancedMesh me (alag Mesh nahi, lag fix).
            editorInstancedAdd(def.id, x, y, z);
        }
    } catch (e) { return false; }
    editorBlocks.set(key, { type: def.id, mesh });
    if (save !== false) editorSaveMap();
    return true;
}
function editorRemoveBlock(x, y, z, save) {
    const key = editorBlockKey(x, y, z);
    const b = editorBlocks.get(key);
    if (!b) return false;
    // ⚡ Solid block — InstancedMesh se position hatao (rebuild).
    if (!b.mesh && !editorBlockIsEntity(b.type)) {
        try { editorInstancedRemove(b.type, x, y, z); } catch (e) {}
    } else {
        // Entity (group mesh) — purana tareeqa (remove + dispose).
        try { if (editorGroup && b.mesh) editorGroup.remove(b.mesh); } catch (e) {}
        try {
            if (b.mesh) {
                if (b.mesh.geometry) b.mesh.geometry.dispose();
                if (b.mesh.traverse) b.mesh.traverse((c) => { try { if (c.geometry) c.geometry.dispose(); } catch (e) {} });
            }
        } catch (e) {}
    }
    editorBlocks.delete(key);
    if (save !== false) editorSaveMap();
    return true;
}
function editorClearBlocks() {
    // ⚡ InstancedMeshes ek dafa saaf karo (ek-ek block remove na karo).
    editorInstancedClear();
    const keys = Array.from(editorBlocks.keys());
    keys.forEach((k) => {
        const b = editorBlocks.get(k);
        // Sirf entity meshes (alag Group) yahan remove karo — solid blocks
        // upar InstancedMesh clear se hat gaye.
        if (b && b.mesh) { try { if (editorGroup) editorGroup.remove(b.mesh); } catch (e) {} }
        editorBlocks.delete(k);
    });
    editorSaveMap();
}
// Bina save ke saaf karo (custom map load karte waqt — editor ki saved map na mite).
function editorClearBlocksNoSave() {
    editorInstancedClear();
    const keys = Array.from(editorBlocks.keys());
    keys.forEach((k) => {
        const b = editorBlocks.get(k);
        if (b && b.mesh) { try { if (editorGroup) editorGroup.remove(b.mesh); } catch (e) {} }
        editorBlocks.delete(k);
    });
}
function editorLoadBlocksList(blocks) {
    editorClearBlocksNoSave();
    // ⚡ Batch — 854 blocks bhi ek dafa rebuild (har block par nahi).
    editorInstancedBatching = true;
    try { (blocks || []).forEach((b) => editorAddBlock(b.x, b.y, b.z, b.type, false)); } catch (e) {}
    editorInstancedBatching = false;
    editorInstancedRebuildAll();
}
// 🗺️ CUSTOM MAP GAME — PLAY par custom map select ho to game usi map
// par chale (blocks par). Editor ki map save hai (localStorage), is liye
// custom map load karna safe hai — editor me wapas aane par apni map reload hoti hai.
// 🧱 BLOCKS SOLID — side/head collision chalu (block ke andar nahi ghus
// sakte). Unsolid galat tha (Jimmy: 'hum to blocks ke ander ghus rahe
// hain'). Directional collision + safety net + ground fallback se stuck
// nahi hoge aur deewar ke saath slide kar sako ge.
let EDITOR_BLOCKS_UNSOLID = false;
let isCustomMapGame = false;
// 🏁 PARKOUR — custom map ke entities (editor me place kiye gaye).
// Bot spawns, finish flag, checkpoints. Load par collect hote hain.
let customMapBotSpawns = []; // [{x,y,z}] — bot place kiye gaye cells.
let customMapFinish = null; // {x,y,z} — finish flag cell.
let customMapCheckpoints = []; // [{x,y,z}] — checkpoint flag cells.
let customMapCheckpoint = null; // {x,y,z} — aakhri checkpoint (respawn point, feet Y).
let customMapFinishAt = 0; // Finish dikhane ka waqt (debounce).
let parkourRunStartAt = 0; // 🏁 Parkour run shuru hone ka waqt (performance.now).
let parkourBestMs = 0; // 🏁 Is map par sab se tez finish (ms), 0 = abhi nahi.
let customMapBlueSpawns = []; // 🔵 Blue team spawn squares [{x,y,z}].
let customMapRedSpawns = [];  // 🔴 Red team spawn squares [{x,y,z}].
// 🔵🔴 Meri team — map me dono rang ke square hon to player ID se team
// banti hai (even ID = blue, odd = red — dono team takreeban barabar).
// Sirf ek rang ke square hon to sab usi team me spawn honge.
function customMapMyTeam() {
    if (myTeam === 'blue' || myTeam === 'red') return myTeam;
    const hasBlue = customMapBlueSpawns.length > 0;
    const hasRed = customMapRedSpawns.length > 0;
    if (hasBlue && !hasRed) return 'blue';
    if (hasRed && !hasBlue) return 'red';
    if (!hasBlue && !hasRed) return null;
    let idNum = 0;
    try { idNum = parseInt(getMyPlayerId(), 10) || 0; } catch (e) {}
    return (idNum % 2 === 0) ? 'blue' : 'red';
}
// Team square par spawn point (feet Y = square ke neeche wale block ki top).
function customMapTeamSpawnPoint(team) {
    const list = team === 'blue' ? customMapBlueSpawns : team === 'red' ? customMapRedSpawns : [];
    if (!list.length) return null;
    const sp = list[Math.floor(Math.random() * list.length)];
    return { x: sp.x, y: sp.y - 0.5, z: sp.z };
}
// 🌋 Player lava par khada hai? (lava ke neeche wala cell = lava.)
function editorPlayerOnLava() {
    if (!camera) return false;
    const feetY = camera.position.y - playerHeight;
    const c = editorCellAt(camera.position.x, feetY - 0.1, camera.position.z);
    const b = editorBlocks.get(editorBlockKey(c.x, c.y, c.z));
    return !!(b && b.type === 'lava');
}
// 🏁 Respawn point — aakhri checkpoint ho to wahi, warna map start (0,0).
function customMapRespawnPoint() {
    if (customMapCheckpoint) return { x: customMapCheckpoint.x, y: customMapCheckpoint.y, z: customMapCheckpoint.z };
    const teamPoint = customMapTeamSpawnPoint(customMapMyTeam());
    if (teamPoint) return teamPoint;
    return { x: EDITOR_ORIGIN.x, y: 0.5, z: EDITOR_ORIGIN.z };
}
function customMapRespawn(reason) {
    const rp = customMapRespawnPoint();
    try {
        camera.position.set(rp.x, rp.y + playerHeight, rp.z);
        velocity.set(0, 0, 0); velocity.y = 0; canJump = true;
    } catch (e) {}
    try { if (reason) showGameNotification(reason); } catch (e) {}
}
// 🏁 Parkour time format — 01:01:99 (minute:second:centisecond).
function formatParkourTime(ms) {
    const totalCs = Math.max(0, Math.floor(ms / 10));
    const cs = totalCs % 100;
    const totalSec = Math.floor(totalCs / 100);
    const sec = totalSec % 60;
    const min = Math.floor(totalSec / 60);
    const pad = (n) => String(n).padStart(2, '0');
    return pad(min) + ':' + pad(sec) + ':' + pad(cs);
}
// 🏁 Finish score — jitna tez finish, utna zyada score.
// Coins (score): 300 se shuru, har second par 2 kam, kam se kam 20.
// XP: 150 se shuru, har second par 1 kam, kam se kam 10.
function parkourFinishScore(ms) {
    const sec = Math.floor(ms / 1000);
    return {
        coins: Math.max(20, 300 - sec * 2),
        xp: Math.max(10, 150 - sec)
    };
}
// 🏁 Map ka start point (checkpoint nahi — bilkul shuru).
function customMapStartPoint() {
    const teamPoint = customMapTeamSpawnPoint(customMapMyTeam());
    if (teamPoint) return teamPoint;
    return { x: EDITOR_ORIGIN.x, y: 0.5, z: EDITOR_ORIGIN.z };
}
// ⏱️ Parkour timer HUD — screen par upar beech me chalta time.
function updateParkourTimerHud() {
    if (typeof document === 'undefined') return;
    let el = document.getElementById('parkour-timer');
    if (!isParkourMap || !gameStarted || !parkourRunStartAt) {
        if (el) el.style.display = 'none';
        return;
    }
    if (!el) {
        el = document.createElement('div');
        el.id = 'parkour-timer';
        el.style.cssText = 'position:absolute;top:112px;left:50%;transform:translateX(-50%);background:rgba(0,0,0,0.55);color:#ffd700;padding:6px 16px;border-radius:8px;font-family:monospace;font-size:20px;font-weight:900;z-index:100;pointer-events:none;';
        document.body.appendChild(el);
    }
    el.style.display = 'block';
    const txt = '⏱️ ' + formatParkourTime(performance.now() - parkourRunStartAt) + (parkourBestMs ? '  🏆 ' + formatParkourTime(parkourBestMs) : '');
    if (el.textContent !== txt) el.textContent = txt;
}
// 🏁 Finish! Time chat me, score pending rewards me, banda wapis start par,
// timer dobara shuru.
function parkourFinish() {
    const ms = parkourRunStartAt ? (performance.now() - parkourRunStartAt) : 0;
    const timeText = formatParkourTime(ms);
    const score = parkourFinishScore(ms);
    const isBest = !parkourBestMs || ms < parkourBestMs;
    if (isBest) parkourBestMs = ms;
    matchPendingCoins += score.coins;
    matchPendingXP += score.xp;
    try { socket.emit('parkourScore', { coins: matchPendingCoins, bestMs: parkourBestMs }); } catch (e) {}
    const line = '🏁 ' + (playerName || 'Player') + ' finished in ' + timeText + ' (+' + score.coins + ' score' + (isBest ? ', 🏆 best time!' : '') + ')';
    try { appendChatMessage('', line, '#ffd700'); } catch (e) {}
    try {
        const cc = document.getElementById('chat-container');
        if (cc) { cc.style.display = 'block'; cc.style.opacity = '1'; }
    } catch (e) {}
    // Doosre players ko bhi chat me dikhe.
    try {
        const msgId = (socket.id || 'local') + '-finish-' + Date.now();
        shownChatIds.add(msgId);
        socket.emit('sendChatMessage', { id: msgId, message: '🏁 finished in ' + timeText + ' (+' + score.coins + ' score)' });
    } catch (e) {}
    try { showGameNotification(line); } catch (e) {}
    try { playSound('levelup'); } catch (e) {}
    // Wapis shuru me — checkpoint saaf, start point par, timer fresh.
    customMapCheckpoint = null;
    const sp = customMapStartPoint();
    try {
        camera.position.set(sp.x, sp.y + playerHeight, sp.z);
        velocity.set(0, 0, 0); velocity.y = 0; canJump = true;
    } catch (e) {}
    parkourRunStartAt = performance.now();
}
// 🔄 R dabao — parkour reset: wapis start par, checkpoint saaf, time 00:00:00.
function parkourResetRun() {
    if (!isParkourMap || !isCustomMapGame || !camera) return;
    customMapCheckpoint = null;
    const sp = customMapStartPoint();
    try {
        camera.position.set(sp.x, sp.y + playerHeight, sp.z);
        velocity.set(0, 0, 0); velocity.y = 0; canJump = true;
    } catch (e) {}
    parkourRunStartAt = performance.now(); // ⏱️ Time 0 se dobara.
    try { updateParkourTimerHud(); } catch (e) {}
    try { showGameNotification('🔄 RESET — back at the start, time restarted from 00:00:00!'); } catch (e) {}
}
// 🚩 Q dabao — aakhri checkpoint par wapis (time chalta rahega).
function parkourGoCheckpoint() {
    if (!isParkourMap || !isCustomMapGame || !camera) return;
    if (!customMapCheckpoint) {
        try { showGameNotification('🚩 No checkpoint reached yet — get to a checkpoint flag first!'); } catch (e) {}
        return;
    }
    try {
        camera.position.set(customMapCheckpoint.x, customMapCheckpoint.y + playerHeight, customMapCheckpoint.z);
        velocity.set(0, 0, 0); velocity.y = 0; canJump = true;
    } catch (e) {}
    try { showGameNotification('🚩 Back at the CHECKPOINT!'); } catch (e) {}
}
// 🏁🚩🌋 PARKOUR TICK — har frame custom-map game me: lava = respawn,
// finish flag = complete, checkpoint flag = respawn point set.
function customMapParkourTick() {
    if (!isCustomMapGame || !camera || isDeadLocal) return;
    try { updateParkourTimerHud(); } catch (e) {}
    // 🌋 Lava par khade ho to respawn (checkpoint ya start).
    if (editorPlayerOnLava()) { customMapRespawn('🔥 LAVA! Try again!'); return; }
    const px = camera.position.x, pz = camera.position.z, feetY = camera.position.y - playerHeight;
    // 🏁 Finish flag — 1.5m ke andar aao to parkour complete.
    if (customMapFinish) {
        const dx = px - customMapFinish.x, dz = pz - customMapFinish.z;
        const dy = feetY - customMapFinish.y;
        if (dx * dx + dz * dz < 2.25 && Math.abs(dy) < 3) {
            if (performance.now() - customMapFinishAt > 3000) {
                customMapFinishAt = performance.now();
                parkourFinish();
            }
        }
    }
    // 🚩 Checkpoint — 1.5m ke andar aao to respawn point yahi set.
    for (let i = 0; i < customMapCheckpoints.length; i++) {
        const cp = customMapCheckpoints[i];
        const dx = px - cp.x, dz = pz - cp.z;
        const dy = feetY - cp.y;
        if (dx * dx + dz * dz < 2.25 && Math.abs(dy) < 3) {
            if (!customMapCheckpoint || customMapCheckpoint.x !== cp.x || customMapCheckpoint.y !== cp.y || customMapCheckpoint.z !== cp.z) {
                customMapCheckpoint = { x: cp.x, y: cp.y + 0.5, z: cp.z }; // Feet Y = cell top.
                try { showGameNotification('✅ CHECKPOINT! You will respawn here now.'); } catch (e) {}
                try { playSound('click'); } catch (e) {}
            }
            break;
        }
    }
}
function loadCustomMapForGame(mapId) {
    // Sirf built-in code wala map (Jimmy ka default map) load hoga.
    // MAP EDITOR game me nahi hai — map alag website se banta hai.
    let code = null;
    const bm = MAPS.find((x) => x.id === mapId);
    if (bm && bm.code) code = bm.code;
    if (!code) return false;
    const dec = decodeMapCode(code);
    if (!dec || !dec.blocks || !dec.blocks.length) return false;
    try {
        if (!editorGroup) { editorGroup = new THREE.Group(); editorGroup.name = 'editorGroup'; if (scene) scene.add(editorGroup); }
        editorGroup.visible = true;
        editorLoadBlocksList(dec.blocks);
    } catch (e) { return false; }
    // 🏁 Parkour entities collect karo (bot/finish/checkpoint).
    customMapBotSpawns = []; customMapFinish = null; customMapCheckpoints = []; customMapCheckpoint = null;
    customMapBlueSpawns = []; customMapRedSpawns = [];
    try {
        editorBlocks.forEach((b, k) => {
            const pp = k.split(',').map(Number);
            if (b.type === 'bot') customMapBotSpawns.push({ x: pp[0], y: pp[1], z: pp[2] });
            else if (b.type === 'finish') customMapFinish = { x: pp[0], y: pp[1], z: pp[2] };
            else if (b.type === 'checkpoint') customMapCheckpoints.push({ x: pp[0], y: pp[1], z: pp[2] });
            else if (b.type === 'team_blue') customMapBlueSpawns.push({ x: pp[0], y: pp[1], z: pp[2] });
            else if (b.type === 'team_red') customMapRedSpawns.push({ x: pp[0], y: pp[1], z: pp[2] });
        });
    } catch (e) {}
    // 🏃 PARKOUR category — jis map me checkpoint ya finish flag ho.
    // Aise map me haath me sirf knife hoga aur damage 0 — koi kisi ko
    // nahi maar sakega.
    isParkourMap = !!((bm && bm.section === 'parkour') || customMapFinish || customMapCheckpoints.length);
    isCustomMapGame = true;
    return true;
}
function clearCustomMapGame() {
    isCustomMapGame = false;
    try { if (editorGroup) editorGroup.visible = false; } catch (e) {}
    // Editor ki apni map wapas lao (custom map ke blocks hatao).
    try { editorClearBlocksNoSave(); if (editorBlocks.size === 0) editorLoadMap(); } catch (e) {}
}
// 9x9 platform (grass, y=0) — default map.
function editorBuildPlatform() {
    const ox = EDITOR_ORIGIN.x, oz = EDITOR_ORIGIN.z;
    const half = Math.floor(EDITOR_SIZE / 2);
    for (let gx = -half; gx <= half; gx++) {
        for (let gz = -half; gz <= half; gz++) {
            editorAddBlock(ox + gx, 0, oz + gz, 'grass', false);
        }
    }
    editorSaveMap();
}
function editorSaveMap() {
    try {
        const arr = [];
        editorBlocks.forEach((b, k) => { const p = k.split(',').map(Number); arr.push([p[0], p[1], p[2], b.type]); });
        localStorage.setItem(editorMapKey(), JSON.stringify(arr));
    } catch (e) {}
}
function editorLoadMap() {
    // Saved map ho to wahi load karo, warna 9x9 platform banao.
    let loaded = false;
    try {
        const raw = localStorage.getItem(editorMapKey());
        if (raw) {
            const arr = JSON.parse(raw);
            if (Array.isArray(arr) && arr.length) {
                arr.forEach((it) => { if (Array.isArray(it) && it.length >= 4) editorAddBlock(it[0], it[1], it[2], it[3], false); });
                loaded = true;
            }
        }
    } catch (e) { loaded = false; }
    if (!loaded) editorBuildPlatform();
    return loaded;
}
// 🗺️ MAP CODE — export/import (skin code jaisa: PXM1|name|blocks).
// Har block = 6 base36 chars: x(2) + y(1) + z(2) + type(1).
// x/z origin se relative (-20..+20 → +20 offset), y 0..32, type 0..26
// (27: 18 full + 5 slabs + lava + 3 items — bot/finish/checkpoint).
// Code Jimmy mujhe de to main us map ko PLAY SETTINGS me hamesha ke
// liye add kar dun (MAPS me bake). Export karte hi map local custom
// maps me bhi aa jata hai (Play Settings me dikhta hai).
const MAP_CODE_PREFIX = 'PXM1';
function _mapB36(n, len) {
    const chars = '0123456789abcdefghijklmnopqrstuvwxyz';
    let s = '';
    for (let i = 0; i < len; i++) { s = chars[n % 36] + s; n = Math.floor(n / 36); }
    return s;
}
function _mapFromB36(s) { return parseInt(s, 36); }
function encodeMapCode(name, blocks) {
    const cleanName = String(name || 'My Map').replace(/\|/g, ' ').trim().slice(0, 30) || 'My Map';
    let data = '';
    const list = Array.isArray(blocks) ? blocks : [];
    list.forEach((b) => {
        const rx = b.x - EDITOR_ORIGIN.x + 20;
        const rz = b.z - EDITOR_ORIGIN.z + 20;
        const ti = EDITOR_BLOCKS.findIndex((x) => x.id === b.type);
        if (rx < 0 || rx > 40 || rz < 0 || rz > 40 || b.y < 0 || b.y > 32 || ti < 0) return;
        data += _mapB36(rx, 2) + _mapB36(b.y, 1) + _mapB36(rz, 2) + _mapB36(ti, 1);
    });
    return MAP_CODE_PREFIX + '|' + cleanName + '|' + data;
}
function decodeMapCode(code) {
    // Returns { name, blocks: [{x,y,z,type}] } ya null (invalid).
    // PXM2 = naya format (koi limit nahi: x,z -10000..10000, y 0..1000,
    // har block 9 chars). PXM1 = purana (41x41x32, 6 chars), ab bhi chalta hai.
    try {
        if (typeof code !== 'string') return null;
        const parts = code.trim().split('|');
        if (parts.length !== 3 || (parts[0] !== 'PXM2' && parts[0] !== MAP_CODE_PREFIX)) return null;
        const name = (parts[1] || 'My Map').trim().slice(0, 30) || 'My Map';
        const data = parts[2] || '';
        const blocks = [];
        if (parts[0] === 'PXM2') {
            if (!data.length || data.length % 9 !== 0) return null;
            for (let i = 0; i < data.length; i += 9) {
                const chunk = data.slice(i, i + 9);
                const rx = _mapFromB36(chunk.slice(0, 3));
                const y = _mapFromB36(chunk.slice(3, 5));
                const rz = _mapFromB36(chunk.slice(5, 8));
                const ti = _mapFromB36(chunk.slice(8, 9));
                if (isNaN(rx) || isNaN(y) || isNaN(rz) || isNaN(ti)) return null;
                if (rx < 0 || rx > 20000 || rz < 0 || rz > 20000 || y < 0 || y > 1000 || ti < 0 || ti >= EDITOR_BLOCKS.length) return null;
                blocks.push({ x: EDITOR_ORIGIN.x + rx - 10000, y, z: EDITOR_ORIGIN.z + rz - 10000, type: EDITOR_BLOCKS[ti].id });
            }
        } else {
            if (!data.length || data.length % 6 !== 0) return null;
            for (let i = 0; i < data.length; i += 6) {
                const chunk = data.slice(i, i + 6);
                const rx = _mapFromB36(chunk.slice(0, 2));
                const y = _mapFromB36(chunk.slice(2, 3));
                const rz = _mapFromB36(chunk.slice(3, 5));
                const ti = _mapFromB36(chunk.slice(5, 6));
                if (isNaN(rx) || isNaN(y) || isNaN(rz) || isNaN(ti)) return null;
                if (rx < 0 || rx > 40 || rz < 0 || rz > 40 || y < 0 || y > 32 || ti < 0 || ti >= EDITOR_BLOCKS.length) return null;
                blocks.push({ x: EDITOR_ORIGIN.x + rx - 20, y, z: EDITOR_ORIGIN.z + rz - 20, type: EDITOR_BLOCKS[ti].id });
            }
        }
        if (!blocks.length) return null;
        return { name, blocks };
    } catch (e) { return null; }
}
function editorBlocksList() {
    const arr = [];
    editorBlocks.forEach((b, k) => { const p = k.split(',').map(Number); arr.push({ x: p[0], y: p[1], z: p[2], type: b.type }); });
    return arr;
}
// 📦 CUSTOM MAPS — export ki hui maps (localStorage, per-account).
// Ye Play Settings ke maps me WorldX ke saath dikhti hain.
function customMapsKey() { return (typeof skinAccountId !== 'undefined' && skinAccountId) ? ('pointerx_custom_maps_' + skinAccountId) : 'pointerx_custom_maps_v1'; }
function getCustomMaps() {
    try {
        const raw = localStorage.getItem(customMapsKey());
        if (!raw) return [];
        const arr = JSON.parse(raw);
        if (!Array.isArray(arr)) return [];
        return arr.filter((m) => m && m.id && m.name && m.code && decodeMapCode(m.code));
    } catch (e) { return []; }
}
function saveCustomMap(name, code) {
    const dec = decodeMapCode(code);
    if (!dec) return null;
    const maps = getCustomMaps();
    const id = 'custom_' + Date.now().toString(36) + Math.floor(Math.random() * 1000).toString(36);
    maps.push({ id, name: dec.name, code });
    try { localStorage.setItem(customMapsKey(), JSON.stringify(maps)); } catch (e) {}
    return id;
}
function removeCustomMap(id) {
    const maps = getCustomMaps().filter((m) => m.id !== id);
    try { localStorage.setItem(customMapsKey(), JSON.stringify(maps)); } catch (e) {}
}
// Sab maps (built-in + custom) — Play Settings + pickMap isi se chalte hain.
function getAllMaps() {
    // MAP EDITOR hata diya — custom maps bhi nahi, sirf WorldX.
    return MAPS.slice();
}
function getCustomMapById(id) {
    const m = getCustomMaps().find((x) => x.id === id);
    return m || null;
}
// Column (x,z) me sab se unchi block-top jo player ke paon (feetY) ke
// barabar ya neeche ho. Koi block nahi to -Infinity (void).
// 🧱 Blocks PURE SOLID — corner par khade ho to bhi na giro.
// Player ek point nahi, uska footprint hai (radius 0.3). Zameen ki height
// centre + 8 points (circle) me sab se unchi block-top hoti hai — agar
// body ka koi bhi hissa block par hai to support milegi (adha-adha nahi).
function editorGroundHeight(x, z, feetY, radius) {
    const r = (typeof radius === 'number') ? radius : 0.3;
    let best = editorGroundHeightPoint(x, z, feetY);
    if (r > 0) {
        for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2;
            const g = editorGroundHeightPoint(x + Math.cos(a) * r, z + Math.sin(a) * r, feetY);
            if (g > best) best = g;
        }
    }
    return best;
}
// Ek point (x,z) ke neeche sab se unchi block-top (feetY ke barabar/neeche).
function editorGroundHeightPoint(x, z, feetY) {
    const cx = Math.floor(x + 0.5), cz = Math.floor(z + 0.5);
    let best = -Infinity;
    editorBlocks.forEach((b, k) => {
        const p = k.split(',').map(Number);
        // 🎯 Entity ki koi zameen nahi (flag/bot par khade nahi ho sakte).
        if (editorBlockIsEntity(b.type)) return;
        if (p[0] === cx && p[2] === cz) {
            const top = editorBlockTopY(p[1], b.type);
            if (top <= feetY + 0.1 && top > best) best = top;
        }
    });
    return best;
}
// 🛡️ Feet se upar sab se neeche wali block-top — jis block ke andar
// feet hon uski top (zameen ke andar ghus jao to us par wapas khada karo).
// editorGroundHeight (Infinity) sab se UNCHI top deta hai (galat — upar
// wali platform par teleport ho jao ge); ye sab se NEECHE wali top deta hai.
function editorGroundTopAbove(x, z, feetY) {
    const cx = Math.floor(x + 0.5), cz = Math.floor(z + 0.5);
    let best = Infinity;
    editorBlocks.forEach((b, k) => {
        const p = k.split(',').map(Number);
        if (editorBlockIsEntity(b.type)) return;
        if (p[0] === cx && p[2] === cz) {
            const top = editorBlockTopY(p[1], b.type);
            if (top >= feetY - 0.01 && top < best) best = top;
        }
    });
    return best === Infinity ? -Infinity : best;
}
function editorIsSolidCell(x, y, z) {
    const b = editorBlocks.get(editorBlockKey(x, y, z));
    if (!b) return false;
    return !editorBlockIsEntity(b.type); // 🎯 Entity solid nahi.
}
// Point (x,y,z) kisi block ke andar hai ya nahi (player collision ke liye).
// Slab sirf cell ke neeche aadhe hisse me hai — upar aadha hissa khaali hai.
// 🎯 Entity (bot/flag) solid nahi — uske andar se chala ja sakta hai.
function editorPointInBlock(x, y, z) {
    const c = editorCellAt(x, y, z);
    const b = editorBlocks.get(editorBlockKey(c.x, c.y, c.z));
    if (!b) return false;
    if (editorBlockIsEntity(b.type)) return false;
    if (editorBlockIsSlab(b.type)) return y <= c.y;
    return true;
}
// 🧱 EDITOR HUD — hotbar (block inventory), EXIT + CLEAR buttons, instructions.
function editorSelectBlock(slot) {
    if (slot < 0 || slot >= EDITOR_BLOCKS.length) return;
    editorSelected = slot;
    try { updateEditorHotbar(); } catch (e) {}
}
function createEditorHotbar() {
    if (document.getElementById('editor-hotbar')) return;
    const bar = document.createElement('div');
    bar.id = 'editor-hotbar';
    bar.style.cssText = 'position:fixed;left:50%;bottom:14px;transform:translateX(-50%);display:flex;flex-wrap:wrap;gap:6px;max-width:540px;justify-content:center;z-index:1000001;font-family:monospace;';
    document.body.appendChild(bar);
    updateEditorHotbar();
    // 🖱️ Mouse wheel — editor me block badlo (aage/peeche cycle).
    if (!window._editorWheelBound) {
        window._editorWheelBound = true;
        window.addEventListener('wheel', (e) => {
            if (!isEditorMode) return;
            e.preventDefault();
            const dir = e.deltaY > 0 ? 1 : -1;
            const n = EDITOR_BLOCKS.length;
            editorSelectBlock((editorSelected + dir + n) % n);
        }, { passive: false });
    }
}
function updateEditorHotbar() {
    const bar = document.getElementById('editor-hotbar');
    if (!bar) return;
    bar.innerHTML = EDITOR_BLOCKS.map((b, i) => {
        const sel = i === editorSelected;
        // Slot 0-8: key 1-9; slot 9-17: Shift+1-9; slot 18+: wheel/click.
        const keyHint = i < 9 ? String(i + 1) : (i < 18 ? ('⇧' + String(i - 8)) : 'Wheel');
        return `<div class="editor-hotbar-slot" data-slot="${i}" style="width:52px;height:52px;display:flex;flex-direction:column;align-items:center;justify-content:center;background:${sel ? 'rgba(255,215,0,0.25)' : 'rgba(0,0,0,0.55)'};border:${sel ? '3px solid #ffd700' : '2px solid rgba(255,255,255,0.35)'};border-radius:8px;cursor:pointer;user-select:none;">
            <span style="font-size:22px;line-height:1;">${b.icon}</span>
            <span style="font-size:9px;color:#fff;font-weight:900;text-align:center;line-height:1.1;">${b.name}</span>
            <span style="font-size:9px;color:#aaa;">${keyHint}</span>
        </div>`;
    }).join('');
    bar.querySelectorAll('.editor-hotbar-slot').forEach((el) => {
        el.addEventListener('click', () => editorSelectBlock(Number(el.dataset.slot)));
        el.addEventListener('mousedown', (e) => e.stopPropagation());
    });
}
function createEditorHUD() {
    if (document.getElementById('editor-hud')) return;
    const hud = document.createElement('div');
    hud.id = 'editor-hud';
    hud.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:1000000;font-family:monospace;';
    hud.innerHTML = `
        <div style="position:absolute;top:12px;left:12px;background:rgba(0,0,0,0.55);color:#fff;padding:10px 12px;border-radius:8px;font-size:12px;line-height:1.6;pointer-events:auto;">
            <div style="font-size:14px;font-weight:900;color:#00ffcc;">🧱 MAP EDITOR</div>
            <div>🖱️ Right click = place block &nbsp;•&nbsp; Left click = remove block</div>
            <div>⌨️ WASD = move &nbsp;•&nbsp; Space = jump &nbsp;•&nbsp; 1-9 = block (Shift+1-9 = second row) &nbsp;•&nbsp; Wheel = change block</div>
            <div id="editor-fly-help">F = fly • P = preview (real game) • O = blocks &amp; items • Space = jump</div>
            <div>🌍 9x9 platform — the rest is void (sky). Fall down and you respawn.</div>
            <div id="editor-tex-count">🎨 Block textures: put &lt;block&gt;-&lt;face&gt;.webp in textures/blocks/ (e.g. grass-top.webp)</div>
        </div>
        <button id="editor-exit-btn" style="position:absolute;top:12px;right:12px;padding:10px 18px;font-size:14px;font-weight:900;background:linear-gradient(180deg,#ff5c5c,#ff3333);color:white;border:none;border-radius:8px;cursor:pointer;pointer-events:auto;box-shadow:0 3px 0 #b91c1c;">🚪 EXIT EDITOR</button>
        <button id="editor-export-btn" style="position:absolute;top:60px;right:12px;padding:8px 14px;font-size:12px;font-weight:900;background:#2a6cff;color:white;border:none;border-radius:8px;cursor:pointer;pointer-events:auto;">📤 EXPORT MAP</button>
        <button id="editor-clear-btn" style="position:absolute;top:104px;right:12px;padding:8px 14px;font-size:12px;font-weight:900;background:#475569;color:white;border:none;border-radius:8px;cursor:pointer;pointer-events:auto;">↺ CLEAR MAP</button>
        <button id="editor-fly-btn" style="position:absolute;top:148px;right:12px;padding:8px 14px;font-size:12px;font-weight:900;background:#475569;color:white;border:none;border-radius:8px;cursor:pointer;pointer-events:auto;">✈️ FLY: OFF</button>
    `;
    document.body.appendChild(hud);
    const exitBtn = document.getElementById('editor-exit-btn');
    if (exitBtn) exitBtn.addEventListener('click', () => { try { exitMapEditor(); } catch (e) {} });
    const exportBtn = document.getElementById('editor-export-btn');
    if (exportBtn) exportBtn.addEventListener('click', () => { try { openMapExportDialog(); } catch (e) {} });
    const flyBtn = document.getElementById('editor-fly-btn');
    if (flyBtn) flyBtn.addEventListener('click', () => { try { toggleEditorFly(); } catch (e) {} });
    const clearBtn = document.getElementById('editor-clear-btn');
    if (clearBtn) clearBtn.addEventListener('click', () => {
        if (!confirm('Clear the map? Only the 9x9 platform will remain.')) return;
        try { editorClearBlocks(); editorBuildPlatform(); } catch (e) {}
    });
}
// 📤 MAP EXPORT — pehle naam puchho, phir code do (PXM1|name|blocks).
// Export karte hi map Play Settings ke maps me aa jata hai (custom map).
// Code mujhe (Muse) do to main ise PLAY SETTINGS me hamesha ke liye add kar dun.
function openMapExportDialog() {
    if (document.getElementById('map-export-dialog')) return;
    // Pointer lock chhoro taake naam type kar sako.
    try { document.exitPointerLock(); } catch (e) {}
    const dlg = document.createElement('div');
    dlg.id = 'map-export-dialog';
    dlg.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.75);z-index:1000002;display:flex;align-items:center;justify-content:center;font-family:monospace;';
    dlg.innerHTML = `
        <div style="background:rgba(8,16,60,0.98);padding:20px;border-radius:12px;width:520px;max-width:92vw;color:white;box-sizing:border-box;">
            <div style="font-size:16px;font-weight:900;color:#00ffcc;">📤 EXPORT MAP</div>
            <div style="font-size:12px;color:#aaa;margin-top:6px;line-height:1.5;">Give the map a name — on export this map will appear in <b>Play Settings</b>, and you will get a <b>code</b>; give it to me (Muse) and I will add it permanently.</div>
            <input id="map-export-name" type="text" maxlength="30" placeholder="Map name (e.g. My Castle)" style="width:100%;margin-top:12px;padding:10px;font-size:14px;border-radius:6px;border:1px solid #444;background:#111;color:#fff;box-sizing:border-box;">
            <div style="display:flex;gap:8px;margin-top:12px;">
                <button id="map-export-confirm-btn" style="flex:1;padding:10px;font-size:13px;font-weight:900;background:#2a6cff;color:white;border:none;border-radius:6px;cursor:pointer;">📤 EXPORT</button>
                <button id="map-export-cancel-btn" style="flex:1;padding:10px;font-size:13px;font-weight:900;background:#475569;color:white;border:none;border-radius:6px;cursor:pointer;">Cancel</button>
            </div>
            <div id="map-export-result" style="display:none;margin-top:14px;">
                <div style="font-size:12px;color:#00ffcc;font-weight:900;">✅ Map exported — it is now in Play Settings!</div>
                <div style="font-size:12px;color:#aaa;margin-top:6px;">Send this code to me (Muse) — I will add it to PLAY SETTINGS permanently:</div>
                <textarea id="map-export-code" readonly style="width:100%;height:90px;margin-top:8px;padding:8px;font-size:11px;font-family:monospace;border-radius:6px;border:1px solid #444;background:#111;color:#00ffcc;box-sizing:border-box;resize:vertical;"></textarea>
                <div style="display:flex;gap:8px;margin-top:10px;">
                    <button id="map-export-copy-btn" style="flex:1;padding:10px;font-size:13px;font-weight:900;background:#00aa66;color:white;border:none;border-radius:6px;cursor:pointer;">📋 COPY CODE</button>
                    <button id="map-export-close-btn" style="flex:1;padding:10px;font-size:13px;font-weight:900;background:#475569;color:white;border:none;border-radius:6px;cursor:pointer;">Close</button>
                </div>
            </div>
        </div>
    `;
    document.body.appendChild(dlg);
    const nameInput = document.getElementById('map-export-name');
    if (nameInput) { nameInput.value = 'My Map'; try { nameInput.focus(); nameInput.select(); } catch (e) {} }
    document.getElementById('map-export-cancel-btn').addEventListener('click', () => { dlg.remove(); try { document.body.requestPointerLock(); } catch (e) {} });
    document.getElementById('map-export-confirm-btn').addEventListener('click', () => {
        const nm = (nameInput ? nameInput.value : '').trim() || 'My Map';
        let code = '';
        try { code = encodeMapCode(nm, editorBlocksList()); } catch (e) { code = ''; }
        if (!code) { try { alert('Export failed — the map is empty or the code could not be created.'); } catch (e) {} return; }
        // Custom map save karo (Play Settings me aa jayega).
        try { saveCustomMap(nm, code); } catch (e) {}
        const res = document.getElementById('map-export-result');
        if (res) res.style.display = 'block';
        const codeEl = document.getElementById('map-export-code');
        if (codeEl) codeEl.value = code;
        document.getElementById('map-export-copy-btn').addEventListener('click', () => {
            try {
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    navigator.clipboard.writeText(code).then(() => { document.getElementById('map-export-copy-btn').textContent = '✅ COPIED!'; }).catch(() => { codeEl.select(); document.execCommand('copy'); });
                } else { codeEl.select(); document.execCommand('copy'); document.getElementById('map-export-copy-btn').textContent = '✅ COPIED!'; }
            } catch (e) { try { codeEl.select(); document.execCommand('copy'); } catch (e2) {} }
        });
        document.getElementById('map-export-close-btn').addEventListener('click', () => { dlg.remove(); try { document.body.requestPointerLock(); } catch (e) {} });
    });
}
function removeEditorHUD() {
    const hud = document.getElementById('editor-hud');
    if (hud) hud.remove();
    const bar = document.getElementById('editor-hotbar');
    if (bar) bar.remove();
    try { if (editorHighlight) { editorHighlight.visible = false; } } catch (e) {}
}
// 🧱 ENTER / EXIT MAP EDITOR.
function enterMapEditor() {
    return; // MAP EDITOR hata diya (Jimmy) — editor kabhi nahi khulega.
    if (isEditorMode) return;
    if (!scene || !camera || !renderer) return;
    // 🌌 Editor alag void — match results/timer yahan nahi chalenge.
    try { hideMatchResults(); } catch (e) {}
    // Lobby chhupao (remove nahi — wapas aane par dobara dikhana hai).
    const overlay = document.getElementById('name-overlay');
    if (overlay) overlay.style.display = 'none';
    // Game HUD chhupao (gun, weapon bar, health, score, timer) — sirf
    // crosshair dikhao (block aim karne ke liye) + editor HUD.
    try {
        ['hud', 'score-dots', 'match-timer', 'weapon-bar', 'chat-container'].forEach((id) => { const el = document.getElementById(id); if (el) el.style.display = 'none'; });
        const ch = document.getElementById('crosshair'); if (ch) ch.style.display = 'block';
        if (gun) gun.visible = false;
        if (pistol) pistol.visible = false;
        if (knife) knife.visible = false;
    } catch (e) {}
    // Editor group banao + map load karo (saved ho to wahi, warna 9x9).
    // Hamesha saved map reload karo — custom map game ke blocks na rahen.
    try {
        if (!editorGroup) { editorGroup = new THREE.Group(); editorGroup.name = 'editorGroup'; scene.add(editorGroup); }
        editorGroup.visible = true;
        editorClearBlocksNoSave();
        editorLoadMap();
    } catch (e) {}
    // Sky — din wala neela (building ke liye roshan). Wapas aane par restore.
    try { editorSavedSky = scene.background; scene.background = new THREE.Color(0x87ceeb); } catch (e) {}
    // Raycaster + highlight (target block ka wireframe).
    try {
        if (!editorRaycaster) editorRaycaster = new THREE.Raycaster();
        if (!editorHighlight) {
            editorHighlight = new THREE.LineSegments(
                new THREE.EdgesGeometry(new THREE.BoxGeometry(1.02, 1.02, 1.02)),
                new THREE.LineBasicMaterial({ color: 0xffffff })
            );
            editorHighlight.visible = false;
            scene.add(editorHighlight);
        }
        editorHighlight.visible = true;
    } catch (e) {}
    // Player spawn — platform centre ke upar.
    const ox = EDITOR_ORIGIN.x, oz = EDITOR_ORIGIN.z;
    try {
        camera.position.set(ox, 0.5 + playerHeight, oz);
        yaw = 0; pitch = 0;
        velocity.set(0, 0, 0);
        editorVelY = 0; editorCanJump = true;
        canJump = true;
    } catch (e) {}
    moveForward = false; moveBackward = false; moveLeft = false; moveRight = false; isCrouching = false;
    editorFlying = false; editorFlyUp = false; editorFlyDown = false;
    editorPreview = false; editorItemsOpen = false;
    isEditorMode = true;
    gameStarted = true;
    try { createEditorHUD(); createEditorHotbar(); } catch (e) {}
    try { document.body.requestPointerLock(); } catch (e) {}
}
function exitMapEditor() {
    if (!isEditorMode) return;
    isEditorMode = false;
    editorFlying = false; editorFlyUp = false; editorFlyDown = false;
    editorPreview = false; editorItemsOpen = false;
    try { const _pt = document.getElementById('editor-preview-tag'); if (_pt) _pt.remove(); } catch (e) {}
    try { const _ip = document.getElementById('editor-items-panel'); if (_ip) _ip.remove(); } catch (e) {}
    gameStarted = false;
    try { document.exitPointerLock(); } catch (e) {}
    isLocked = false;
    try { removeEditorHUD(); } catch (e) {}
    // 🌌 Editor void se bahar — doosre players/bots wapas dikhao.
    try {
        Object.keys(otherPlayers).forEach((id) => {
            const p = otherPlayers[id];
            if (p && p.mesh) p.mesh.visible = true;
            if (p && p.nameTag && !p.isDead) p.nameTag.visible = true;
        });
    } catch (e) {}
    // Editor group chhupao (map save hai — dobara aane par wahi milegi).
    try { if (editorGroup) editorGroup.visible = false; } catch (e) {}
    try { if (editorHighlight) editorHighlight.visible = false; } catch (e) {}
    // Sky wapas.
    try { if (editorSavedSky !== null && editorSavedSky !== undefined) scene.background = editorSavedSky; } catch (e) {}
    // Crosshair chhupao, camera wapas.
    try { const ch = document.getElementById('crosshair'); if (ch) ch.style.display = 'none'; } catch (e) {}
    try { if (camera) camera.position.set(0, playerHeight, 0); } catch (e) {}
    try { if (velocity) velocity.set(0, 0, 0); } catch (e) {}
    moveForward = false; moveBackward = false; moveLeft = false; moveRight = false; isCrouching = false;
    // Lobby wapas dikhao.
    const overlay = document.getElementById('name-overlay');
    if (overlay) overlay.style.display = '';
    // Agar overlay remove ho chuka ho (game se aaye hon) to lobby dobara banao.
    if (!overlay) {
        try {
            const auth = window.firebaseAuth;
            const currentUser = auth ? auth.currentUser : null;
            if (currentUser) showGoogleNamePrompt(currentUser); else initNamePrompt();
        } catch (e) {}
    }
    try { updateHUD(); } catch (e) {}
}
// 🧱 EDITOR raycast — camera ke centre se pehla block jo mile.
function editorRaycastBlock() {
    if (!editorRaycaster || !camera || !editorGroup) return null;
    try {
        if (editorGroup) editorGroup.updateMatrixWorld(true);
        editorRaycaster.setFromCamera({ x: 0, y: 0 }, camera);
        editorRaycaster.far = EDITOR_REACH;
        const meshes = [];
        // ⚡ InstancedMeshes (har type ka ek) + entity Groups.
        editorInstanced.forEach((rec) => { if (rec.inst) meshes.push(rec.inst); });
        editorBlocks.forEach((b) => { if (b.mesh) meshes.push(b.mesh); });
        if (!meshes.length) return null;
        // recursive=true — entity Group ke andar child meshes bhi hit hon.
        const hits = editorRaycaster.intersectObjects(meshes, true);
        if (!hits.length) return null;
        const hit = hits[0];
        // ⚡ InstancedMesh hit — instanceId se block ki (bx,by,bz) nikalo.
        if (hit.object && hit.object.isInstancedMesh && typeof hit.instanceId === 'number') {
            const typeId = hit.object.userData ? hit.object.userData.blockType : null;
            const rec = typeId ? editorInstanced.get(typeId) : null;
            const pp = (rec && rec.positions) ? rec.positions[hit.instanceId] : null;
            if (!pp) return null;
            return {
                face: hit.face, point: hit.point, distance: hit.distance,
                object: { userData: { editorBlock: true, bx: pp.x, by: pp.y, bz: pp.z } }
            };
        }
        return hit;
    } catch (e) { return null; }
}
// Left click — selected block lagao (hit block ke face ki bahar wali taraf).
function editorPlaceBlock() {
    const hit = editorRaycastBlock();
    if (!hit || !hit.face || !hit.object || !hit.object.userData) return false;
    const n = hit.face.normal;
    const bx = hit.object.userData.bx, by = hit.object.userData.by, bz = hit.object.userData.bz;
    if (typeof bx !== 'number' || typeof by !== 'number' || typeof bz !== 'number') return false;
    const tx = bx + Math.round(n.x), ty = by + Math.round(n.y), tz = bz + Math.round(n.z);
    if (ty < 0 || ty > EDITOR_MAX_Y) return false;
    if (Math.abs(tx - EDITOR_ORIGIN.x) > 20 || Math.abs(tz - EDITOR_ORIGIN.z) > 20) return false;
    // Player ke body se takrane wala block na lagao (poora body AABB,
    // sirf centre cell nahi — warna banda block ke andar phas jata).
    const def = EDITOR_BLOCKS[editorSelected] || EDITOR_BLOCKS[0];
    if (camera) {
        const feetY = camera.position.y - playerHeight;
        const px = camera.position.x, pz = camera.position.z;
        const bMinY = ty - 0.5, bMaxY = def.slab ? ty : ty + 0.5;
        const overlapX = (tx + 0.5 > px - 0.3) && (tx - 0.5 < px + 0.3);
        const overlapZ = (tz + 0.5 > pz - 0.3) && (tz - 0.5 < pz + 0.3);
        const overlapY = (bMaxY > feetY) && (bMinY < feetY + playerHeight);
        if (overlapX && overlapZ && overlapY) return false;
    }
    return editorAddBlock(tx, ty, tz, def.id, true);
}
// Right click — hit block hatao.
function editorRemoveBlockAtCursor() {
    const hit = editorRaycastBlock();
    if (!hit || !hit.object || !hit.object.userData) return false;
    const bx = hit.object.userData.bx, by = hit.object.userData.by, bz = hit.object.userData.bz;
    if (typeof bx !== 'number' || typeof by !== 'number' || typeof bz !== 'number') return false;
    return editorRemoveBlock(bx, by, bz, true);
}
function editorUpdateHighlight() {
    if (!editorHighlight) return;
    if (editorPreview) { editorHighlight.visible = false; return; }
    const hit = editorRaycastBlock();
    if (!hit || !hit.object || !hit.object.userData) { editorHighlight.visible = false; return; }
    const hb = hit.object.userData;
    const isSlab = editorBlockIsSlab(editorGetBlock(hb.bx, hb.by, hb.bz));
    editorHighlight.position.set(hb.bx, isSlab ? hb.by - 0.25 : hb.by, hb.bz);
    editorHighlight.scale.set(1, isSlab ? 0.5 : 1, 1);
    editorHighlight.visible = true;
}
// Player body (paon se sar tak) kisi block se takra raha hai? (X/Z move ke liye.)
// 🧱 Block ke CHARO SIDES solid, pura block nahi (Jimmy: 'block ke charo
// sides solid karo pura block nahi, crouch kerne pe ander na ghusein').
// (px,pz) column me koi solid block [loY, hiY] height range se takra raha
// hai? Upar khade ho sakte ho (ground alag hai), aur body block ki height
// se overlap na kare to guzar sakte ho (crouch gap). Sirf SIDE se ander
// ghusna roko. Poori body height CONTINUOUS check hoti hai (feet se sar
// tak) — pehle discrete heights (0.3/0.7/1.2) the, crouch me kam heights
// check hoti thin aur banda side se block ke ander ghus jata tha.
function editorSideBlockedAt(px, pz, loY, hiY) {
    const bx = Math.floor(px + 0.5), bz = Math.floor(pz + 0.5);
    const yFrom = Math.floor(loY) - 1, yTo = Math.ceil(hiY) + 1;
    for (let by = yFrom; by <= yTo; by++) {
        const b = editorBlocks.get(editorBlockKey(bx, by, bz));
        if (!b) continue;
        if (editorBlockIsEntity(b.type)) continue;
        const bMinY = by - 0.5;
        const bMaxY = editorBlockIsSlab(b.type) ? by : by + 0.5;
        if (bMaxY > loY && bMinY < hiY) return true;
    }
    return false;
}
// 🧍 Khade hone ki jagah hai? (sar +1.62 tak free — Shift chhorne par
// khade hone se pehle check karo, warna sar block ke andar ghus jata hai.)
function editorCanStand(x, z, feetY) {
    if (!isCustomMapGame) return true;
    if (EDITOR_BLOCKS_UNSOLID) return true; // 🧱 Unsolid — ceiling rokegi nahi.
    const loY = feetY + 1.2, hiY = feetY + 1.57;
    if (editorSideBlockedAt(x, z, loY, hiY)) return false;
    for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        if (editorSideBlockedAt(x + Math.cos(a) * 0.3, z + Math.sin(a) * 0.3, loY, hiY)) return false;
    }
    return true;
}
// 🧱 Directional body check — axis 'x' ho to sirf X wale points
// (aage/peeche wale points nahi), axis 'z' ho to sirf Z wale points.
// Pehle pura circle (8 points) check hota tha, is liye bagal wali deewar
// bhi aage chalne se rok deti thi (W dabao to lagta tha aage wall hai,
// jab ke deewar bagal me thi). Ab deewar ke saath slide kar sako ge.
// axis na do to pura circle (general check — game loop me istemal NAHI,
// wahan editorCentreInBlock hai, warna bagal wali deewar phir pin kar degi).
function editorBodyBlocked(x, z, axis) {
    if (!camera) return false;
    if (EDITOR_BLOCKS_UNSOLID) return false; // 🧱 Unsolid — koi side wall nahi.
    const feetY = camera.position.y - playerHeight;
    // 🧱 Charo sides solid — body span [feet+0.3, sar-0.05] CONTINUOUS.
    // feet+0.3 se shuru (halka sink ho to arround solid na ho), sar tak.
    // Crouch (1.0) me span chhota — 1-block gap se guzar sako, lekin side
    // wali deewar (jo span se takraye) crouch me bhi ander nahi ghusne degi.
    const loY = feetY + 0.3;
    const hiY = feetY + playerHeight - 0.05;
    if (editorSideBlockedAt(x, z, loY, hiY)) return true;
    const r = 0.3;
    for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const ca = Math.cos(a), sa = Math.sin(a);
        // Directional: X move me sirf PURE X points (angle 0/180),
        // Z move me sirf PURE Z points (angle 90/270). Diagonal points
        // (45/135/225/315) me bhi side-component hota hai, is liye bagal
        // wali deewar phir bhi aage chalne se rok deti thi — ab nahi rokegi.
        if (axis === 'x' && Math.abs(ca) < 0.9) continue;
        if (axis === 'z' && Math.abs(sa) < 0.9) continue;
        if (editorSideBlockedAt(x + ca * r, z + sa * r, loY, hiY)) return true;
    }
    return false;
}
// 🛡️ Centre-only check — player ka CENTRE asal me block ke andar hai?
// Safety net + swept midpoint ke liye SIRF ye istemal karo, pura circle
// NAHI: bagal wali deewar radius (0.3) ke andar ho to pura circle blocked
// bolta tha aur safety net har frame wapas lastGoodPos par phenk deta tha
// — W dabao to aage invisible wall lagti thi, directional fix ke bawajood
// (Jimmy: "same"). Centre bahar ho to slide hone do; deewar me ghusna
// axis wale pure points (0.3 aage) pehle hi rok dete hain, centre kabhi
// andar ja hi nahi sakta. Centre andar = asal me ghus gaye, tab roko.
function editorCentreInBlock(x, z) {
    if (!camera) return false;
    if (EDITOR_BLOCKS_UNSOLID) return false;
    const feetY = camera.position.y - playerHeight;
    return editorSideBlockedAt(x, z, feetY + 0.3, feetY + playerHeight - 0.05);
}
// ⛏️ MINECRAFT-STYLE COLLISION (Jimmy: 'jis tarha minecraft me hote hain,
// ache se wese kerdo') — player ka AABB hitbox (0.6 wide, Minecraft jaisa),
// blocks full solid cubes (slab aadha). Movement axis-by-axis clip hoti
// hai: deewar par ruk jao, saath slide karo, block par land karo, sar
// ceiling se takraye, slab par step-up (0.6, Minecraft step height).
// Banda kabhi block ke ander nahi ghus sakta — crouch me bhi nahi,
// kyun ke hitbox kabhi solid block se overlap hi nahi karta.
const MC_HALF = 0.3;   // hitbox half-width (0.6 wide — Minecraft player)
const MC_STEP = 0.6;   // step height (slab par bina jump chadho)
const MC_EPS = 0.001;
function mcBlockAABB(bx, by, bz, type) {
    return {
        minX: bx - 0.5, maxX: bx + 0.5,
        minY: by - 0.5, maxY: editorBlockIsSlab(type) ? by : by + 0.5,
        minZ: bz - 0.5, maxZ: bz + 0.5
    };
}
function mcPlayerBox() {
    const feetY = camera.position.y - playerHeight;
    return {
        minX: camera.position.x - MC_HALF, maxX: camera.position.x + MC_HALF,
        minY: feetY, maxY: feetY + playerHeight,
        minZ: camera.position.z - MC_HALF, maxZ: camera.position.z + MC_HALF
    };
}
// Ek axis par delta move karo, solid blocks se clip karke (Minecraft).
// Actual moved delta return karo. Camera position update hoti hai.
function mcMoveAxis(axis, delta) {
    if (delta === 0) return 0;
    if (EDITOR_BLOCKS_UNSOLID && (axis !== 'y' || delta > 0)) {
        // Unsolid experiment: sides/ceiling se guzar jao, zameen par land.
        if (axis === 'x') camera.position.x += delta;
        else if (axis === 'y') camera.position.y += delta;
        else camera.position.z += delta;
        return delta;
    }
    const box = mcPlayerBox();
    const sweep = {
        minX: box.minX + Math.min(0, axis === 'x' ? delta : 0),
        maxX: box.maxX + Math.max(0, axis === 'x' ? delta : 0),
        minY: box.minY + Math.min(0, axis === 'y' ? delta : 0),
        maxY: box.maxY + Math.max(0, axis === 'y' ? delta : 0),
        minZ: box.minZ + Math.min(0, axis === 'z' ? delta : 0),
        maxZ: box.maxZ + Math.max(0, axis === 'z' ? delta : 0)
    };
    const x0 = Math.floor(sweep.minX + 0.5), x1 = Math.floor(sweep.maxX + 0.5);
    const y0 = Math.floor(sweep.minY + 0.5), y1 = Math.floor(sweep.maxY + 0.5);
    const z0 = Math.floor(sweep.minZ + 0.5), z1 = Math.floor(sweep.maxZ + 0.5);
    let allowed = delta;
    for (let bx = x0; bx <= x1; bx++) for (let by = y0; by <= y1; by++) for (let bz = z0; bz <= z1; bz++) {
        const b = editorBlocks.get(editorBlockKey(bx, by, bz));
        if (!b || editorBlockIsEntity(b.type)) continue;
        const bb = mcBlockAABB(bx, by, bz, b.type);
        // Perpendicular axes par overlap zaroori (epsilon ke saath — deewar
        // ko chhoote hue slide, zameen par khade, ceiling ko chhoote hue
        // crouch gap se guzar — ye sab chalna chahiye).
        if (axis !== 'x' && !(box.maxX > bb.minX + MC_EPS && box.minX < bb.maxX - MC_EPS)) continue;
        if (axis !== 'y' && !(box.maxY > bb.minY + MC_EPS && box.minY < bb.maxY - MC_EPS)) continue;
        if (axis !== 'z' && !(box.maxZ > bb.minZ + MC_EPS && box.minZ < bb.maxZ - MC_EPS)) continue;
        // Pehle se block ke ander ho (teleport/spawn/growth) to aur ander
        // mat jao — bahar nikalna allowed hai. (Normal play me AABB kabhi
        // overlap hota hi nahi; ye sirf recovery hai.)
        const axisOverlap =
            (axis === 'x' && box.maxX > bb.minX + MC_EPS && box.minX < bb.maxX - MC_EPS) ||
            (axis === 'y' && box.maxY > bb.minY + MC_EPS && box.minY < bb.maxY - MC_EPS) ||
            (axis === 'z' && box.maxZ > bb.minZ + MC_EPS && box.minZ < bb.maxZ - MC_EPS);
        if (axisOverlap) {
            const pc = axis === 'x' ? (box.minX + box.maxX) / 2 : axis === 'y' ? (box.minY + box.maxY) / 2 : (box.minZ + box.maxZ) / 2;
            const bc = axis === 'x' ? (bb.minX + bb.maxX) / 2 : axis === 'y' ? (bb.minY + bb.maxY) / 2 : (bb.minZ + bb.maxZ) / 2;
            if ((delta > 0 && bc > pc) || (delta < 0 && bc < pc)) allowed = 0;
            continue;
        }
        if (axis === 'x') {
            if (delta > 0 && bb.minX >= box.maxX - MC_EPS) allowed = Math.min(allowed, bb.minX - box.maxX);
            else if (delta < 0 && bb.maxX <= box.minX + MC_EPS) allowed = Math.max(allowed, bb.maxX - box.minX);
        } else if (axis === 'y') {
            if (delta > 0 && bb.minY >= box.maxY - MC_EPS) allowed = Math.min(allowed, bb.minY - box.maxY);
            else if (delta < 0 && bb.maxY <= box.minY + MC_EPS) allowed = Math.max(allowed, bb.maxY - box.minY);
        } else {
            if (delta > 0 && bb.minZ >= box.maxZ - MC_EPS) allowed = Math.min(allowed, bb.minZ - box.maxZ);
            else if (delta < 0 && bb.maxZ <= box.minZ + MC_EPS) allowed = Math.max(allowed, bb.maxZ - box.minZ);
        }
    }
    if (delta > 0) allowed = Math.max(0, Math.min(delta, allowed));
    else allowed = Math.min(0, Math.max(delta, allowed));
    if (axis === 'x') camera.position.x += allowed;
    else if (axis === 'y') camera.position.y += allowed;
    else camera.position.z += allowed;
    return allowed;
}
// Player AABB ke neeche support hai? (feet se 0.6 neeche tak block top —
// sneak edge protection ke liye, Minecraft jaisa.)
function mcHasSupport() {
    const box = mcPlayerBox();
    const x0 = Math.floor(box.minX + 0.5), x1 = Math.floor(box.maxX + 0.5);
    const z0 = Math.floor(box.minZ + 0.5), z1 = Math.floor(box.maxZ + 0.5);
    const yTop = Math.floor(box.minY + 0.5), yBot = Math.floor(box.minY - MC_STEP + 0.5);
    for (let bx = x0; bx <= x1; bx++) for (let bz = z0; bz <= z1; bz++) {
        if (!(box.maxX > bx - 0.5 + MC_EPS && box.minX < bx + 0.5 - MC_EPS)) continue;
        if (!(box.maxZ > bz - 0.5 + MC_EPS && box.minZ < bz + 0.5 - MC_EPS)) continue;
        for (let by = yTop; by >= yBot; by--) {
            const b = editorBlocks.get(editorBlockKey(bx, by, bz));
            if (!b || editorBlockIsEntity(b.type)) continue;
            const top = editorBlockIsSlab(b.type) ? by : by + 0.5;
            if (top <= box.minY + MC_EPS && top >= box.minY - MC_STEP) return true;
        }
    }
    return false;
}
// Horizontal move + Minecraft step-up (0.6) — slab par bina jump chadho,
// poora block (1.0) par nahi (jump karna padega, Minecraft jaisa).
// Sneak (crouch) edge protection: crouch me kinare se nahi girte
// (Minecraft) — Shift chhoro to giro ge.
function mcMoveHorizontal(axis, delta, onGround) {
    if (delta === 0) return 0;
    const sneakEdge = isCrouching && onGround && !editorFlying && !EDITOR_BLOCKS_UNSOLID;
    if (sneakEdge && mcHasSupport()) {
        let tryDelta = delta;
        for (let i = 0; i < 5; i++) {
            const sx = camera.position.x, sy = camera.position.y, sz = camera.position.z;
            const moved = mcMoveHorizontalStep(axis, tryDelta, onGround);
            if (mcHasSupport()) return moved;
            camera.position.set(sx, sy, sz);
            tryDelta /= 2;
            if (Math.abs(tryDelta) < 0.001) return 0;
        }
        return 0;
    }
    return mcMoveHorizontalStep(axis, delta, onGround);
}
function mcMoveHorizontalStep(axis, delta, onGround) {
    if (delta === 0) return 0;
    const moved = mcMoveAxis(axis, delta);
    if (!onGround || Math.abs(moved - delta) < MC_EPS) return moved;
    const noStepX = camera.position.x, noStepY = camera.position.y, noStepZ = camera.position.z;
    if (axis === 'x') camera.position.x -= moved; else camera.position.z -= moved;
    mcMoveAxis('y', MC_STEP);
    const stepMoved = mcMoveAxis(axis, delta);
    mcMoveAxis('y', -MC_STEP);
    if (Math.abs(stepMoved) > Math.abs(moved) + MC_EPS) return stepMoved;
    camera.position.set(noStepX, noStepY, noStepZ);
    return moved;
}
// Poora movement (dx, dy, dz) Minecraft style resolve karo.
// Return { onGround, hitCeiling } — landing/ceiling ke liye.
function mcCollideMove(dx, dy, dz) {
    let onGround = false, hitCeiling = false;
    const movedY = mcMoveAxis('y', dy);
    if (dy < 0 && movedY > dy + MC_EPS) onGround = true;
    if (dy > 0 && movedY < dy - MC_EPS) hitCeiling = true;
    // Deewar ke saath movement Minecraft jaisa hai — banda phasna nahi
    // chahiye, rasta band nahi hona chahiye. Tang ledge par wall lagne
    // se tez slide karke neeche gir jata tha, is liye wall friction hai:
    // diagonal me ek axis wall se takraye to slide wali axis slow (35%)
    // ho jati hai — rukti nahi, phasna nahi, lekin control mil jata hai
    // ke saamne wali jagah ki taraf steer kar sako bina gire.
    const sx = camera.position.x, sz = camera.position.z;
    const movedX = mcMoveHorizontal('x', dx, onGround);
    const movedZ = mcMoveHorizontal('z', dz, onGround);
    const xBlocked = Math.abs(movedX) < Math.abs(dx) - 0.001;
    const zBlocked = Math.abs(movedZ) < Math.abs(dz) - 0.001;
    if (xBlocked && !zBlocked && dz !== 0) {
        camera.position.z = sz + (camera.position.z - sz) * 0.35;
    } else if (zBlocked && !xBlocked && dx !== 0) {
        camera.position.x = sx + (camera.position.x - sx) * 0.35;
    }
    return { onGround, hitCeiling };
}
function editorJump() {
    if (!isEditorMode || !editorCanJump) return;
    editorVelY = JUMP_VELOCITY;
    editorCanJump = false;
    try { playSound('jump'); } catch (e) {}
}
// ✈️ FLY MODE toggle — F ya HUD button se. On karte hi gravity band,
// off karte hi neeche giro (swept landing se block par land).
function toggleEditorFly() {
    if (!isEditorMode) return;
    editorFlying = !editorFlying;
    editorFlyUp = false; editorFlyDown = false;
    editorVelY = 0;
    if (editorFlying) editorCanJump = true;
    const btn = document.getElementById('editor-fly-btn');
    if (btn) {
        btn.textContent = editorFlying ? '✈️ FLY: ON' : '✈️ FLY: OFF';
        btn.style.background = editorFlying ? '#00aa66' : '#475569';
    }
    const help = document.getElementById('editor-fly-help');
    if (help) help.textContent = editorFlying ? '✈️ FLY ON — Space = up • Shift = down • F = fly off' : 'F = fly mode (udna) • Space = jump';
}
// 👁️ PREVIEW MODE toggle — P se. HUD/hotbar chhupao, highlight band,
// block lagana/hatana band. Chalo/udo waisa hi (map player ki nazar se dekho).
// 👁️ PREVIEW = PLAYTEST — P se editor <-> real game.
// ON: editor camera save karo, game mode me jao (gun haath me, real moves,
// voxel map par — custom-map game jaisa), HUD/hotbar chhupao.
// OFF: wapas editor (camera wahi), gun chhupao, HUD/hotbar wapas.
function toggleEditorPreview() {
    if (!isEditorMode && !editorPreview) return; // Na editor, na playtest.
    if (!editorPreview) {
        // --- PLAYTEST ON (editor -> real game) ---
        editorSavedCam = {
            x: camera.position.x, y: camera.position.y, z: camera.position.z,
            yaw, pitch, flying: editorFlying
        };
        editorPreview = true;
        isEditorMode = false;
        isCustomMapGame = true; // Voxel ground/collision (editor blocks).
        gameStarted = true;
        try { if (velocity) velocity.set(0, 0, 0); } catch (e) {}
        canJump = true;
        editorFlying = false; editorFlyUp = false; editorFlyDown = false;
        // 🔫 Gun haath me (real game jaisi).
        try {
            if (gun) gun.visible = (currentWeapon === 1);
            if (pistol) pistol.visible = (currentWeapon === 2);
            if (knife) knife.visible = (currentWeapon === 3);
        } catch (e) {}
        try { const ch = document.getElementById('crosshair'); if (ch) ch.style.display = ''; } catch (e) {}
    } else {
        // --- PLAYTEST OFF (real game -> editor) ---
        editorPreview = false;
        isCustomMapGame = false;
        isEditorMode = true;
        // 🔫 Gun chhupao (editor me gun nahi).
        try { if (gun) gun.visible = false; if (pistol) pistol.visible = false; if (knife) knife.visible = false; } catch (e) {}
        // Editor camera wapas (jahan chhora tha).
        if (editorSavedCam && camera) {
            camera.position.set(editorSavedCam.x, editorSavedCam.y, editorSavedCam.z);
            yaw = editorSavedCam.yaw; pitch = editorSavedCam.pitch;
            editorFlying = !!editorSavedCam.flying;
        }
        editorFlyUp = false; editorFlyDown = false;
        editorVelY = 0; editorCanJump = true;
        try { if (velocity) velocity.set(0, 0, 0); } catch (e) {}
        canJump = true;
    }
    const hud = document.getElementById('editor-hud');
    if (hud) hud.style.display = editorPreview ? 'none' : 'block';
    const bar = document.getElementById('editor-hotbar');
    // ⚠️ 'flex' explicit — '' karne se cssText wala display:flex khatam ho
    // jata hai aur hotbar vertical column ban jata hai (preview se wapas).
    if (bar) bar.style.display = editorPreview ? 'none' : 'flex';
    if (editorPreview && editorHighlight) editorHighlight.visible = false;
    let tag = document.getElementById('editor-preview-tag');
    if (editorPreview) {
        if (!tag) {
            tag = document.createElement('div');
            tag.id = 'editor-preview-tag';
            tag.style.cssText = 'position:fixed;top:12px;left:50%;transform:translateX(-50%);background:rgba(0,0,0,0.6);color:#00ffcc;padding:8px 16px;border-radius:20px;font-size:13px;font-weight:900;font-family:monospace;z-index:1000001;pointer-events:none;';
            tag.textContent = '👁️ PREVIEW — like the real game • press P to go back to editing';
            document.body.appendChild(tag);
        }
        tag.style.display = 'block';
    } else if (tag) {
        tag.style.display = 'none';
    }
}
// 🧱 BLOCKS & ITEMS panel — O se kholo/band karo (editor me, playtest me nahi).
// Sare 23 blocks ek grid me (icon + naam + rang). Click karo to block select
// ho jaye aur panel band (pointer lock wapas). Bahar click = band.
function toggleEditorItems() {
    if (!isEditorMode || editorPreview) return;
    editorItemsOpen = !editorItemsOpen;
    let panel = document.getElementById('editor-items-panel');
    if (editorItemsOpen) {
        if (!panel) {
            panel = document.createElement('div');
            panel.id = 'editor-items-panel';
            panel.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.75);z-index:1000002;display:flex;align-items:center;justify-content:center;font-family:monospace;';
            const cellHTML = (b, i) => {
                const col = '#' + (b.color || b.top || 0x888888).toString(16).padStart(6, '0');
                return '<div class="editor-item-cell" data-slot="' + i + '" style="width:86px;padding:10px 4px;text-align:center;background:rgba(255,255,255,0.08);border:2px solid rgba(255,255,255,0.25);border-radius:10px;cursor:pointer;"><div style="font-size:28px;">' + b.icon + '</div><div style="font-size:11px;color:#fff;margin-top:4px;">' + b.name + '</div><div style="width:22px;height:10px;margin:6px auto 0;background:' + col + ';border-radius:3px;border:1px solid rgba(255,255,255,0.4);"></div></div>';
            };
            const blockCells = EDITOR_BLOCKS.map((b, i) => (!b.entity ? cellHTML(b, i) : '')).join('');
            const itemCells = EDITOR_BLOCKS.map((b, i) => (b.entity ? cellHTML(b, i) : '')).join('');
            panel.innerHTML = '<div style="background:rgba(8,16,60,0.98);padding:20px;border-radius:14px;max-width:640px;width:92vw;max-height:86vh;overflow:auto;color:white;box-sizing:border-box;"><div style="display:flex;justify-content:space-between;align-items:center;"><div style="font-size:16px;font-weight:900;color:#00ffcc;">🧱 BLOCKS & ITEMS</div><button id="editor-items-close" style="padding:6px 12px;font-size:13px;font-weight:900;background:#475569;color:white;border:none;border-radius:6px;cursor:pointer;">✕</button></div><div style="font-size:12px;color:#aaa;margin-top:4px;">Click to select — press O to close.</div><div style="font-size:13px;font-weight:900;color:#ffcc00;margin-top:14px;">🧱 BLOCKS</div><div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;justify-content:center;">' + blockCells + '</div><div style="font-size:13px;font-weight:900;color:#00ffcc;margin-top:16px;">🎯 ITEMS — place them wherever you want</div><div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;justify-content:center;">' + itemCells + '</div></div>';
            document.body.appendChild(panel);
            panel.querySelectorAll('.editor-item-cell').forEach((cell) => {
                cell.addEventListener('click', () => {
                    const slot = parseInt(cell.dataset.slot, 10);
                    if (!isNaN(slot)) { try { editorSelectBlock(slot); } catch (e) {} }
                    toggleEditorItems();
                });
            });
            const closeBtn = document.getElementById('editor-items-close');
            if (closeBtn) closeBtn.addEventListener('click', () => toggleEditorItems());
            panel.addEventListener('click', (e) => { if (e.target === panel) toggleEditorItems(); });
        }
        panel.style.display = 'flex';
        try { document.exitPointerLock(); } catch (e) {}
    } else {
        if (panel) panel.style.display = 'none';
        try { document.body.requestPointerLock(); } catch (e) {}
    }
}
// 🧱 EDITOR physics — WASD + jump + gravity, blocks par land, void = respawn.
function updateEditorMode(delta) {
    if (!isEditorMode || !camera) return;
    camera.rotation.order = 'YXZ';
    camera.rotation.y = yaw;
    camera.rotation.x = pitch;
    camera.rotation.z = 0;
    // Movement (WASD) — game jaisi direction (forward = -Z rotated by yaw).
    const ix = (moveRight ? 1 : 0) - (moveLeft ? 1 : 0);
    const iz = (moveForward ? 1 : 0) - (moveBackward ? 1 : 0);
    const moving = (ix !== 0 || iz !== 0);
    let dx = 0, dz = 0;
    if (moving) {
        const len = Math.sqrt(ix * ix + iz * iz);
        const nx2 = ix / len, nz2 = iz / len;
        const sin = Math.sin(yaw), cos = Math.cos(yaw);
        const wx = -sin * nz2 + cos * nx2;
        const wz = -cos * nz2 - sin * nx2;
        const step = 8.0 * delta;
        dx = wx * step;
        dz = wz * step;
    }
    // ✈️ FLY MODE — gravity band, Space = upar, Shift = neeche.
    // ⛏️ Minecraft collision: deewar/ceiling/zameen se takrao, ander nahi.
    if (editorFlying) {
        editorVelY = 0;
        editorCanJump = true;
        const flySpeed = 12.0; // Walk (8) se tez — build ke liye.
        let dy = 0;
        if (editorFlyUp) dy += flySpeed * delta;
        if (editorFlyDown) dy -= flySpeed * delta;
        mcCollideMove(dx, dy, dz);
        // Build limit ke aas-paas hi udo (feet y 0.5 .. 34).
        const feetY = camera.position.y - playerHeight;
        if (feetY < 0.5) camera.position.y = 0.5 + playerHeight;
        if (feetY > 34) camera.position.y = 34 + playerHeight;
        try { editorUpdateHighlight(); } catch (e) {}
        return;
    }
    // ⛏️ Minecraft collision — gravity + AABB resolve (land, slide, step-up).
    editorVelY -= GRAVITY * delta;
    const res = mcCollideMove(dx, editorVelY * delta, dz);
    if (res.hitCeiling && editorVelY > 0) editorVelY = 0;
    if (res.onGround) {
        editorVelY = 0;
        editorCanJump = true;
    } else {
        editorCanJump = false;
    }
    // Void me gir gaye to respawn (platform centre).
    if (camera.position.y - playerHeight < -10) {
        camera.position.set(EDITOR_ORIGIN.x, 0.5 + playerHeight, EDITOR_ORIGIN.z);
        editorVelY = 0;
        editorCanJump = true;
        return;
    }
    try { editorUpdateHighlight(); } catch (e) {}
}
function animate() {
    requestAnimationFrame(animate);
    // 🌌 Alag void har map ke liye — mode ke hisab se world/editor groups.
    try { updateVoidVisibility(); } catch (e) {}

    if (!gameStarted) {
        try {
            if (clock) clock.getDelta();
            if (gun) gun.visible = false;
            if (pistol) pistol.visible = false;
            if (knife) knife.visible = false;
            if (!lobbyCharacter) { try { createLobbyCharacter(); } catch (e) {} }
            try { updateTreeSway(); } catch (e) {} // 🌳 Lobby trees bhi hawa se hilein.
            if (lobbyScene && lobbyCamera && renderer) {
                lobbyCamera.aspect = window.innerWidth / window.innerHeight;
                lobbyCamera.updateProjectionMatrix();
                lobbyCamera.position.set(0, isMobile ? 1.5 : 1.4, isMobile ? 4.2 : 3.4); // 📱 Mobile: camera peeche (character chhota, poora dikhe).
                lobbyCamera.lookAt(0, lobbyPlayerSize * PLAYER_HEIGHT_RATIO, 0);
                renderer.render(lobbyScene, lobbyCamera);
            }
        } catch (e) {}
        return;
    }

    const delta = clock.getDelta();
    try { updateMyEmote(delta); } catch (e) {} // 😂 Apna emote time / laugh expiry.
    // 🧱 MAP EDITOR mode — alag physics (voxel blocks), game physics nahi.
    // Day/night, grass, shadow, gun, movement — sab game wale skip.
    if (isEditorMode) {
        try { updateEditorMode(delta); } catch (e) {}
        try { if (renderer) renderer.render(scene, camera); } catch (e) {}
        return;
    }
    // 🌞🌙 Day/night cycle (Minecraft-style) — sun/moon/roshni har frame.
    try { updateDayNight(delta); } catch (e) {}
    // 🌿 Grass hawa se halki halki hile.
    try { updateGrassSway(); } catch (e) {}
    // 🌳 Trees hawa se hilein (canopy jhoole).
    try { updateTreeSway(); } catch (e) {}
    // 🌑 Apne player ka shadow body player ke peeche lagao.
    try { updateLocalShadowBody(); } catch (e) {}
    camera.rotation.order = 'YXZ';
    camera.rotation.y = yaw;
    // 📷 CAMERA BOB — chalte waqt screen bhi gun ke saath hile (head bob):
    // halki pitch (up/down) + roll (side tilt), gun ke bob se sync.
    // Mara hua / results panel khula ho to bob band.
    const camBob = camBobAmount * ((isDeadLocal || matchResultsOpen) ? 0 : 1);
    // 📷 LANDING SHAKE — jump ke baad land par camera halka shake, phir
    // jaldi khatam (decay). Unchi jump = zyada shake (landShake 1 tak).
    if (landShake > 0) {
        landShake = Math.max(0, landShake - delta * 3.5);
        landShakePhase += delta * 30;
    }
    const landShakeAmt = landShake * ((isDeadLocal || matchResultsOpen) ? 0 : 1);
    camera.rotation.x = pitch + Math.sin(viewBobPhase * 2) * 0.012 * camBob + Math.sin(landShakePhase) * 0.016 * landShakeAmt;
    camera.rotation.z = Math.sin(viewBobPhase) * 0.008 * camBob + Math.cos(landShakePhase * 0.9) * 0.010 * landShakeAmt;
    // 😂 Apna emote — camera bhi dance/laugh ke saath hile (khud ko feel ho).
    if (myEmote) {
        if (myEmote === 'dance') { camera.rotation.z += Math.sin(myEmoteTime * 5.2) * 0.05; camera.rotation.x += Math.sin(myEmoteTime * 2.6) * 0.02; }
        else { camera.rotation.z += Math.sin(myEmoteTime * 11) * 0.02; camera.rotation.x += Math.sin(myEmoteTime * 9) * 0.015; }
    }

    // 🔪 Knife swing animation — chhuri tezi se ghumao, phir wapas.
    // Swing base (diagonal) pose ke upar hota hai, usko khatam nahi karta.
    if (knife && knife.visible && knifeSwing > 0) {
        knifeSwing = Math.max(0, knifeSwing - delta * 3.2);
        const s = Math.sin((1 - knifeSwing) * Math.PI);
        knife.rotation.z = KNIFE_BASE_ROT.z - 0.9 * s;
        knife.rotation.x = KNIFE_BASE_ROT.x - 0.4 * s;
        if (knifeSwing === 0) knife.rotation.set(KNIFE_BASE_ROT.x, 0, KNIFE_BASE_ROT.z);
    }

    for (let i = bloodParticles.length - 1; i >= 0; i--) {
        const p = bloodParticles[i];
        p.life -= delta;
        p.velocity.y -= 15 * delta;
        p.mesh.position.addScaledVector(p.velocity, delta);
        if (p.life <= 0) {
            scene.remove(p.mesh);
            bloodParticles.splice(i, 1);
        }
    }

    Object.keys(otherPlayers).forEach(id => {
        const p = otherPlayers[id];
        if (p.isDead) {
            p.mesh.rotation.order = 'YXZ';
            p.mesh.rotation.x = THREE.MathUtils.lerp(p.mesh.rotation.x, -Math.PI / 2, delta * 8);
            p.mesh.rotation.z = THREE.MathUtils.lerp(p.mesh.rotation.z, -0.5, delta * 8);
            p.mesh.position.y = THREE.MathUtils.lerp(p.mesh.position.y, 0.2, delta * 8);

            p.mesh.traverse(child => {
                if (child.isMesh && child.material) {
                    if (Array.isArray(child.material)) {
                        child.material.forEach(m => {
                            m.transparent = true;
                            m.opacity = Math.max(0, m.opacity - delta * 0.35);
                        });
                    } else {
                        child.material.transparent = true;
                        child.material.opacity = Math.max(0, child.material.opacity - delta * 0.35);
                    }
                }
            });

            if (p.nameTag && p.nameTag.material) {
                p.nameTag.material.opacity = Math.max(0, p.nameTag.material.opacity - delta * 0.35);
                if (p.nameTag.material.opacity <= 0.05) {
                    p.nameTag.visible = false;
                }
            }
        } else if (p.parts && p.parts.leftLeg && p.parts.leftKneeMesh && p.parts.rightLeg && p.parts.rightKneeMesh) {
            // 🚶 WALK ANIMATION (knee joint se neeche wala hissa):
            // Server isMoving bhejta hai, aur position change bhi check
            // hoti hai, taake packet miss bhi ho to walk na ruke.
            // Local +Z = chalne ki direction (mesh +PI rotate ke baad):
            // thigh aage jhule to rotation.x negative, aur us waqt knee
            // bend positive hota hai taake shin (below the knee) peeche
            // ki taraf mude — bilkul insan ke ghutne ki tarah. Rukne par
            // walkAmount dheere dheere 0 ho jata hai, taake pair jhatke
            // se seedhe na hon, smoothly apni base pose par aa jayen.
            let speed = 0;
            if (p.lastPos) {
                const dx = p.mesh.position.x - p.lastPos.x;
                const dz = p.mesh.position.z - p.lastPos.z;
                speed = Math.hypot(dx, dz) / Math.max(delta, 0.001);
            }
            p.lastPos = p.mesh.position.clone();
            const moving = p.isMoving || speed > 0.8;
            p.walkAmount = THREE.MathUtils.lerp(p.walkAmount || 0, moving ? 1 : 0, delta * 8);
            if (moving) p.walkPhase = (p.walkPhase || 0) + delta * (6 + Math.min(speed, 14) * 0.55);
            const ph = p.walkPhase || 0;
            const amt = p.walkAmount || 0;
            const baseLegL = (typeof lobbyCustomParts !== 'undefined' && lobbyCustomParts.leftLeg) ? lobbyCustomParts.leftLeg.rotX : 0;
            const baseLegR = (typeof lobbyCustomParts !== 'undefined' && lobbyCustomParts.rightLeg) ? lobbyCustomParts.rightLeg.rotX : 0;
            const baseKneeL = (typeof lobbyCustomParts !== 'undefined' && lobbyCustomParts.leftKnee) ? lobbyCustomParts.leftKnee.rotX : 0;
            const baseKneeR = (typeof lobbyCustomParts !== 'undefined' && lobbyCustomParts.rightKnee) ? lobbyCustomParts.rightKnee.rotX : 0;
            const swingL = Math.sin(ph) * 0.55;
            const swingR = Math.sin(ph + Math.PI) * 0.55;
            const kneeL = Math.max(0, Math.sin(ph - 0.5)) * 0.95;
            const kneeR = Math.max(0, Math.sin(ph + Math.PI - 0.5)) * 0.95;
            // CROUCH POSE (Shift): halki bend — thigh aage -0.6, knee
            // +1.1, taake pair zameen par rahen aur banda zameen me na
            // ghuse. crouchAmount smooth in/out hota hai, aur walk ke
            // saath bhi chalta hai (crouch-walk).
            p.crouchAmount = THREE.MathUtils.lerp(p.crouchAmount || 0, p.isCrouching ? 1 : 0, delta * 8);
            const cr = p.crouchAmount || 0;
            p.parts.leftLeg.rotation.x = baseLegL - swingL * amt - crouchHip * cr;
            p.parts.rightLeg.rotation.x = baseLegR - swingR * amt - crouchHip * cr;
            applyKneeBend(p.parts.leftKneeMesh, p.parts.leftLeg.rotation, lobbyCustomParts.leftKnee, kneeL * amt + crouchKnee * cr);
            applyKneeBend(p.parts.rightKneeMesh, p.parts.rightLeg.rotation, lobbyCustomParts.rightKnee, kneeR * amt + crouchKnee * cr);
            // HEAD + HANDS PITCH (mouse up/down): jab player upar/neeche
            // dekhe to head aur haath (arms) halka sa jhukein, taake doosre
            // players ko pata chale. Torso nahi jhukta. Pitch server se
            // aata hai (playerMovement -> playerMoved). Upar dekhne par
            // pitch positive hota hai, to head/haath peeche (upar) jhukte hain.
            p.smoothPitch = THREE.MathUtils.lerp(p.smoothPitch || 0, p.lastPitch || 0, delta * 8);
            const baseHeadRotX = (typeof lobbyCustomParts !== 'undefined' && lobbyCustomParts.head) ? lobbyCustomParts.head.rotX : 0;
            const baseHeadRotY = (typeof lobbyCustomParts !== 'undefined' && lobbyCustomParts.head) ? lobbyCustomParts.head.rotY : 0;
            const baseArmLRotX = (typeof lobbyCustomParts !== 'undefined' && lobbyCustomParts.leftArm) ? lobbyCustomParts.leftArm.rotX : 0;
            const baseArmRRotX = (typeof lobbyCustomParts !== 'undefined' && lobbyCustomParts.rightArm) ? lobbyCustomParts.rightArm.rotX : 0;
            if (p.parts.head) p.parts.head.rotation.x = baseHeadRotX - (p.smoothPitch || 0) * 0.4;
            // Head yaw hata diya gaya — head body ke saath hi ghoomta hai.
            if (p.parts.head) p.parts.head.rotation.y = baseHeadRotY;
            if (p.parts.leftArmGroup) p.parts.leftArmGroup.rotation.x = baseArmLRotX - (p.smoothPitch || 0) * 0.4;
            if (p.parts.rightArmGroup) p.parts.rightArmGroup.rotation.x = baseArmRRotX - (p.smoothPitch || 0) * 0.4;
            // Gun haath se pinned hai (rightArmGroup ki child), is liye woh
            // khud hi haath ke saath upar/neeche jati hai — yahan alag se
            // pitch lagane ki zaroorat nahi.
            // 😂 EMOTE — dance/laugh (server se sync, doosre players).
            const _em = p.emote || '';
            p.emoteAmount = THREE.MathUtils.lerp(p.emoteAmount || 0, _em ? 1 : 0, delta * 8);
            if (_em) p.emoteTime = (p.emoteTime || 0) + delta;
            if ((p.emoteAmount || 0) > 0.01 && _em) {
                applyEmotePose(p.parts, p.mesh, _em, p.emoteTime || 0, p.emoteAmount || 0);
                if (p.gunGroup) p.gunGroup.visible = (p.emoteAmount || 0) < 0.5;
            } else if (p.gunGroup && !p.isDoingPushups) {
                p.gunGroup.visible = true; // Emote khatam — gun wapas (pushup branch khud sambhalta hai).
            }
            // 💪 PUSHUP (P): banda zameen par leta hua pushups lagata hai.
            // Mesh aage ki taraf let jata hai (face-down, sir aage), body
            // upar/neeche bob karti hai, gun gayab ho jati hai. (Mesh ki Y
            // playerMoved me set hoti hai — pushupBob wahan use hota hai.)
            p.pushupAmount = THREE.MathUtils.lerp(p.pushupAmount || 0, p.isDoingPushups ? 1 : 0, delta * 8);
            const pu = p.pushupAmount || 0;
            if (pu > 0.01) {
                p.pushupPhase = (p.pushupPhase || 0) + delta * Math.PI * 2 * 0.9; // ~0.9 pushup/sec
                const ps = Math.sin(p.pushupPhase); // -1 (neeche) .. +1 (upar)
                // 💪 PUSHUP ANIMATION — body upar/neeche (bob) + baazu
                // bend/straight (neeche jao to kohniyan muro, upar aao to seedhi).
                p.pushupBob = ps * 0.16; // up/down 0.16 (pehle 0.10 — zyada visible)
                p.mesh.rotation.x = (Math.PI / 2) * pu; // MUNH KE BALL (face-down).
                // Gun gayab (pushups me haath me gun nahi hoti).
                if (p.gunGroup) p.gunGroup.visible = false;
                // Baazu pushup pose — body neeche ho to zyada bend (-1.5),
                // upar ho to seedhe (-0.9). Kohniyan bhi bend hoti hain.
                const armAnim = ps * 0.3;
                if (p.parts.leftArmGroup) p.parts.leftArmGroup.rotation.x = (-1.2 + armAnim) * pu + baseArmLRotX * (1 - pu);
                if (p.parts.rightArmGroup) p.parts.rightArmGroup.rotation.x = (-1.2 + armAnim) * pu + baseArmRRotX * (1 - pu);
                const baseElbL = (typeof lobbyCustomParts !== 'undefined' && lobbyCustomParts.leftElbow) ? lobbyCustomParts.leftElbow.rotX : 0;
                const baseElbR = (typeof lobbyCustomParts !== 'undefined' && lobbyCustomParts.rightElbow) ? lobbyCustomParts.rightElbow.rotX : 0;
                if (p.parts.leftElbow) p.parts.leftElbow.rotation.x = (baseElbL + (1 - ps) * 0.5) * pu + baseElbL * (1 - pu);
                if (p.parts.rightElbow) p.parts.rightElbow.rotation.x = (baseElbR + (1 - ps) * 0.5) * pu + baseElbR * (1 - pu);
                if (p.parts.leftLeg) p.parts.leftLeg.rotation.x = baseLegL * (1 - pu);
                if (p.parts.rightLeg) p.parts.rightLeg.rotation.x = baseLegR * (1 - pu);
            } else {
                p.pushupBob = 0;
                if (p.gunGroup) p.gunGroup.visible = true;
                p.mesh.rotation.x = 0;
            }
        }
    });

    try { updateBots(delta); } catch (e) {} // 🤖 Bots: chalo + goli + respawn.
    // 🪂 Esc dabane par jump pe na atko — hawa me ho (canJump false) to
    // ye block chalta rahe (gravity + landing), warna Esc dabate hi player
    // hawa me atak jata hai. Zameen par ho to pointer lock wapas chahiye.
    if ((isLocked || isMobile || !canJump) && !isDeadLocal && !matchResultsOpen) {
        // 💪 Pushup — camera zameen ke paas (0.45) + up/down bob (animation).
        if (isDoingPushups) pushupPhase += delta * Math.PI * 2 * 0.9; // ~0.9 pushup/sec
        const pushupBobLocal = isDoingPushups ? Math.sin(pushupPhase) * 0.12 : 0;
        targetPlayerHeight = isDoingPushups ? (0.45 + pushupBobLocal) : (isCrouching ? 1.0 : 1.62);
        const _prevPH = playerHeight;
        playerHeight += (targetPlayerHeight - playerHeight) * 15.0 * delta;
        // 🧍 Baitho/khade ho to camera bhi utna hi upar/neeche karo (feet
        // zameen par rahein). Pehle camera gravity se girta tha (feet upar
        // uthte, phir zameen me ghus jate — crouch karte hi zameen ke andar).
        // Ab feet fixed rehte hain, sirf sar upar/neeche hota hai.
        if (camera && playerHeight !== _prevPH) {
            camera.position.y += (playerHeight - _prevPH);
        }
        let moveSpeed = (isDoingPushups || myEmote) ? 0 : (isCrouching && canJump ? 4.0 : 8.0); // 😂 Emote me khade raho (dance chalte hue nahi). // 🌬️ Hawa me crouch = full speed (glide/momentum na toote); zameen par crouch = 4.0.
        // 🚀 Launch push — launch ke baad 500ms tak tez (W=forward,
        // A=left, D=right, S=back — jo daba ho usi direction me push, 2.2x).
        if (!isDoingPushups && performance.now() <= bhopBoostUntil) moveSpeed *= BHOP_BOOST_MULT;
        // 🪂 Jump kareeb gire — hawa me (canJump false) aage ki speed 0.7x,
        // taake jump kar ke itna dur na jao (kareeb giro). Bhop boost par
        // ye nahi lagta (launch tez hi rehta hai).
        if (!isDoingPushups && !canJump && performance.now() > bhopBoostUntil) moveSpeed *= 0.7;

        let inputX = (moveRight ? 1 : 0) - (moveLeft ? 1 : 0);
        let inputZ = (moveForward ? 1 : 0) - (moveBackward ? 1 : 0);
        // 📱 Mobile joystick (analog) — keyboard flags ke saath milao,
        // taake joystick se 360° (kisi bhi angle) chal sako.
        if (isMobile) {
            inputX += mobileMoveX;
            inputZ += mobileMoveZ;
            inputX = Math.max(-1, Math.min(1, inputX));
            inputZ = Math.max(-1, Math.min(1, inputZ));
        }
        const isMoving = (inputX !== 0 || inputZ !== 0);

        const moveVector = new THREE.Vector3();
        if (isMoving) {
            const forward = new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
            const side = new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
            moveVector.addScaledVector(forward, inputZ);
            moveVector.addScaledVector(side, inputX);
            moveVector.normalize();
        }
        // 🎯 Jump direction lock — hawa me jump ke waqt ki direction (locked).
        // Bina key ke jump = seedha upar; hawa me keys sirf halka sa nudge.
        let airSpeedFactor = 1;
        if (!canJump) {
            try { airSpeedFactor = applyJumpDirectionLock(moveVector, isMoving); } catch (e) { airSpeedFactor = 1; }
        }
        const effSpeed = moveSpeed * airSpeedFactor;

        const isDashing = performance.now() <= dashUntil;
        // 🧱 Custom map — side collision ke liye pehle wali (x,z) yaad rakho.
        const prevPX = camera.position.x, prevPZ = camera.position.z;
        if (isDashing) {
            // ⚡ Dash — E se burst (dashDir, DASH_SPEED). Normal movement ki jagah.
            camera.position.addScaledVector(dashDir, DASH_SPEED * delta);
            airVel.copy(dashDir).multiplyScalar(DASH_SPEED);
        } else {
            if (isMoving) camera.position.addScaledVector(moveVector, effSpeed * delta);
            // 🌬️ Air glide — W + jump ke baad sab chhor do to thoda agy glide.
            try { updateAirGlide(delta, isMoving, moveVector, effSpeed); } catch (e) {}
        }
        velocity.y -= GRAVITY * delta;
        if (isCustomMapGame) {
            // ⛏️ MINECRAFT COLLISION — desired movement (dx, dy, dz) ko
            // player AABB hitbox se axis-by-axis clip karo (mcCollideMove).
            // Deewar par ruk jao, saath slide karo, block par land karo,
            // sar ceiling se takraye, slab par step-up. Banda kabhi block
            // ke ander nahi ghus sakta — crouch me bhi nahi.
            const _dx = camera.position.x - prevPX;
            const _dz = camera.position.z - prevPZ;
            camera.position.x = prevPX;
            camera.position.z = prevPZ;
            const _dy = velocity.y * delta;
            const _res = mcCollideMove(_dx, _dy, _dz);
            if (_res.hitCeiling && velocity.y > 0) velocity.y = 0;
            if (_res.onGround) {
                // 🚀 Asal landing (jump ke baad zameen) — sirf tab bhop
                // window kholo. Zameen par khade rehte hue har frame nahi.
                const justLanded = !canJump;
                if (justLanded) {
                    // 🚫 Block par land = grip. Glide momentum khatam,
                    // banda block ke upar slide karke na gire.
                    try { airVel.set(0, 0, 0); } catch (e) {}
                    if (velocity.y < -5) {
                        landShake = Math.min(1, Math.abs(velocity.y) / 12);
                        landShakePhase = 0;
                    }
                    bhopLandUntil = performance.now() + BHOP_LAND_WINDOW_MS;
                    bhopTapArmed = false;
                    bhopJumpUntil = 0;
                    if (isCrouching) { bhopTapArmed = true; bhopArmTime = performance.now(); }
                }
                velocity.y = 0;
                canJump = true;
            }
        } else {
            // WorldX — flat zameen (playerHeight), purana tareeqa.
            camera.position.y += velocity.y * delta;
            if (camera.position.y <= playerHeight) {
                const justLanded = !canJump;
                if (justLanded) {
                    if (velocity.y < -5) {
                        landShake = Math.min(1, Math.abs(velocity.y) / 12);
                        landShakePhase = 0;
                    }
                    bhopLandUntil = performance.now() + BHOP_LAND_WINDOW_MS;
                    bhopTapArmed = false;
                    bhopJumpUntil = 0;
                    if (isCrouching) { bhopTapArmed = true; bhopArmTime = performance.now(); }
                }
                velocity.y = 0;
                canJump = true;
                camera.position.y = playerHeight;
            }
        }
        // 🧱 Custom map — void me gir gaye to respawn (checkpoint ya start).
        if (isCustomMapGame && camera.position.y < -10) {
            const _rp = customMapRespawnPoint();
            camera.position.set(_rp.x, _rp.y + playerHeight, _rp.z);
            velocity.y = 0;
            canJump = true;
        }
        // 🛡️ SAFETY NET — banda ka CENTRE block ke andar ghus gaya ho
        // (Shift/bhop/boost/lag se) to foran wapas last achi jagah par le
        // jao. ⚠️ Centre-only: pura circle yahan tha to bagal wali deewar
        // (radius ke andar) har frame wapas phenkti thi — W par invisible
        // wall, directional fix ke bawajood "same". Centre bahar = slide
        // hone do, axis points deewar me ghusna pehle hi rokte hain.
        if (isCustomMapGame && camera) {
            try {
                if (editorCentreInBlock(camera.position.x, camera.position.z)) {
                    if (lastGoodPos) {
                        camera.position.set(lastGoodPos.x, lastGoodPos.y, lastGoodPos.z);
                        velocity.y = 0;
                    }
                } else {
                    if (!lastGoodPos) lastGoodPos = new THREE.Vector3();
                    lastGoodPos.copy(camera.position);
                }
            } catch (e) {}
        }
        // 🏁🚩🌋 Parkour — lava/finish/checkpoint (custom map game me).
        try { customMapParkourTick(); } catch (e) {}

        // 🔫 AR-9 FULL-AUTO — left click dabaye rakho to rifle lagatar
        // chalti hai (har 100ms = 600 RPM). Sirf AR-9 (weapon 1 + ar9)
        // auto hai; VITA (sniper) semi-auto hai (ek click = ek goli),
        // pistol/revolver ek click = ek goli, knife ek swing/click.
        // shoot() khud hi isInGameGunEditing / isDoingPushups / dead
        // check karta hai.
        if (isMouseHeld && currentWeapon === 1 && equippedGun1 === 'ar9' && performance.now() - lastAutoShotTime >= AR9_FIRE_INTERVAL_MS) {
            lastAutoShotTime = performance.now();
            shoot({ button: 0 });
        }

        // 🔫 VIEWMODEL BOB — chalte waqt gun upar/neeche + halki side
        // sway (jaise chalte hue haath me gun hilti hai). Sirf apni
        // screen par: ye first-person viewmodel (gun/pistol/knife =
        // camera ki child) par lagta hai, is liye dusra player hamari
        // gun ko hilta hua NAHI dekhta (uski gun inGameGunGroups me hai,
        // wahan bob nahi lagta). Khade ho to bob smooth 0 ho jata hai.
        updateViewmodelBob(delta, isMoving, isCrouching);
        if (myEmote) { if (gun) gun.visible = false; if (pistol) pistol.visible = false; if (knife) knife.visible = false; } // 😂 Emote me gun gayab (haath upar / pait par).

        socket.emit('playerMovement', {
            x: camera.position.x, y: camera.position.y, z: camera.position.z,
            // yaw = look direction (poora banda ghoomta hai, head alag nahi).
            yaw: yaw, pitch: pitch, isMoving: isMoving, isCrouching: isCrouching, isDoingPushups: isDoingPushups, emote: myEmote,
            gun1: equippedGun1 // 🎒 Slot 1 gun (AR-9/VITA) — baaki players ko dikhe.
        });
    }

    // 📷 CAMERA BOB (Y) — screen upar/neeche hile. Sirf render ke liye
    // offset lagao, phir wapas hata do — taake physics / shadow /
    // playerMovement ko bob ka asar na pade (sirf screen hile).
    const camBobY = Math.sin(viewBobPhase * 2) * 0.04 * camBob * (isCrouching ? 0.6 : 1);
    camera.position.y += camBobY;
    renderer.render(scene, camera);
    camera.position.y -= camBobY;
}

function onWindowResize() {
    if (!camera || !renderer) return;
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}