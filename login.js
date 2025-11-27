
// --- session notice / logout UI ---
function isSessionValid(){
  try{
    const s = JSON.parse(localStorage.getItem('session_auth_v1')||'null');
    return s && s.expiresAt && Date.now() < s.expiresAt;
  }catch(e){ return false; }
}

function renderSessionNotice(){
  if(!isSessionValid()) return;
  const card = document.querySelector('main.card') || document.body;
  // avoid duplicate
  if(document.getElementById('noah-session-notice')) return;
  const notice = document.createElement('div');
  notice.id = 'noah-session-notice';
  notice.style.margin = '12px 0';
  notice.style.padding = '10px';
  notice.style.borderRadius = '8px';
  notice.style.background = 'linear-gradient(90deg, rgba(159,122,234,0.08), rgba(159,122,234,0.03))';
  notice.innerHTML = `
    <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;">
      <div style="flex:1;color:#4b5563">ระบบตรวจพบว่าคุณยังล็อกอินอยู่ — หากต้องการล็อกอินใหม่ กรุณาออกจากระบบก่อน</div>
      <div>
        <button id="forceLogoutBtn" class="btn ghost">ออกจากระบบ</button>
      </div>
    </div>`;
  card.prepend(notice);
  const btn = document.getElementById('forceLogoutBtn');
  if(btn) btn.addEventListener('click', ()=>{
    localStorage.removeItem('session_auth_v1');
    alert('ออกจากระบบเรียบร้อย กำลังโหลดหน้า Login ใหม่');
    window.location.reload();
  });
}
// call on DOM ready from init (below)

// login.js - handles PIN login UI behaviors for NOAH345 premium login page
// Assumes functions from app.js exist: hashPinLocal, saveSettingsLocal, encryptJSON, saveEncryptedToGist, useRecoveryCode, getAllDataForSync
(function(){
  // helper: ensure functions exist
  function ensure(name){ return (typeof window[name] === 'function') ? window[name] : null; }

  async function init(){
    try{ renderSessionNotice(); }catch(e){}

    // wait until DOM ready
    // elements
    const pinLogin = document.getElementById('pinLogin');
    const loginBtn = document.getElementById('loginBtn');
    const newPin = document.getElementById('newPin');
    const confirmPin = document.getElementById('confirmPin');
    const createPinBtn = document.getElementById('createPinBtn');
    const backupChk = document.getElementById('backupCentralChk');
    const recoveryInput = document.getElementById('recoveryInput');
    const useRecoveryBtn = document.getElementById('useRecoveryBtn');
    const goIndex = document.getElementById('goIndex');

    // login handler
    if(loginBtn){
      loginBtn.addEventListener('click', async ()=>{
        try{
          const p = (pinLogin && pinLogin.value || '').trim();
          if(!p) return alert('กรุณากรอก PIN');
          if(typeof hashPinLocal !== 'function') return alert('ระบบยังไม่พร้อม กรุณาลองใหม่');
          const h = await hashPinLocal(p);
          const s = loadSettings()||{};
          if(s.pinHash && s.pinHash === h){
            const session = { createdAt: Date.now(), expiresAt: Date.now() + (8*60*60*1000) };
            localStorage.setItem('session_auth_v1', JSON.stringify(session));
            alert('ล็อกอินสำเร็จ');
            window.location.href = 'index.html';
          }else{
            alert('PIN ไม่ถูกต้อง');
          }
        }catch(e){ console.error(e); alert('เกิดข้อผิดพลาด: ' + e.message); }
      });
    }

    // create pin handler
    if(createPinBtn){
      createPinBtn.addEventListener('click', async ()=>{
        try{
          const a = (newPin && newPin.value || '').trim();
          const b = (confirmPin && confirmPin.value || '').trim();
          if(!a || !b) return alert('กรุณากรอก PIN และยืนยัน');
          if(a !== b) return alert('PIN ไม่ตรงกัน');
          if(typeof hashPinLocal !== 'function') return alert('ระบบยังไม่พร้อม');
          const h = await hashPinLocal(a);
          saveSettingsLocal({ pinHash: h });
          alert('สร้าง PIN เรียบร้อย');
          // optional backup
          if(backupChk && backupChk.checked && window.__CENTRAL_GIST && window.__CENTRAL_GIST.token){
            try{
              const payload = (typeof getAllDataForSync === 'function') ? getAllDataForSync() : {};
              const encObj = await encryptJSON(payload, a);
              const newId = await saveEncryptedToGist(encObj);
              const s = loadSettings()||{}; s.anonGistId = newId; saveSettings(s);
              alert('สำรองไปยัง Gist กลางเรียบร้อย\nGist ID: ' + newId);
            }catch(err){ console.error(err); alert('การสำรองล้มเหลว: ' + err.message); }
          }
        }catch(e){ console.error(e); alert('เกิดข้อผิดพลาด: ' + e.message); }
      });
    }

    if(useRecoveryBtn){
      useRecoveryBtn.addEventListener('click', async ()=>{
        try{
          const code = (recoveryInput && recoveryInput.value || '').trim();
          if(!code) return alert('กรุณาวาง Recovery Code');
          await useRecoveryCode(code);
          alert('กู้ PIN สำเร็จ กรุณเข้าสู่ระบบด้วย PIN ใหม่');
        }catch(e){ console.error(e); alert('ไม่สามารถกู้ PIN: ' + e.message); }
      });
    }

    if(goIndex){
      goIndex.addEventListener('click', ()=>{ window.location.href = 'index.html'; });
    }
  }

  if(document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', init);
  }else init();
})();