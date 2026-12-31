const $ = (s) => document.querySelector(s);
const state = { vaultKey: null, archive: null, unlocked: false, files: [] };
const enc = new TextEncoder();
const dec = new TextDecoder();
const ITERATIONS = 600000;
const VERSION = 1;
const b64 = (bytes) => { const data = new Uint8Array(bytes); let binary = ""; for (let i=0; i<data.length; i+=0x8000) binary += String.fromCharCode(...data.subarray(i, i+0x8000)); return btoa(binary); };
const un64 = (value) => Uint8Array.from(atob(value), c => c.charCodeAt(0));
const random = (n=32) => crypto.getRandomValues(new Uint8Array(n));
const uuid = () => crypto.randomUUID();

async function deriveKey(password, salt) {
  const material = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({name:"PBKDF2", hash:"SHA-256", salt, iterations:ITERATIONS}, material, {name:"AES-GCM", length:256}, false, ["encrypt","decrypt"]);
}
async function aesEncrypt(key, bytes, aad) {
  const nonce = random(12);
  const ciphertext = await crypto.subtle.encrypt({name:"AES-GCM", iv:nonce, additionalData:enc.encode(aad), tagLength:128}, key, bytes);
  return {nonce:b64(nonce), ciphertext:b64(ciphertext)};
}
async function aesDecrypt(key, item, aad) {
  return crypto.subtle.decrypt({name:"AES-GCM", iv:un64(item.nonce), additionalData:enc.encode(aad), tagLength:128}, key, un64(item.ciphertext));
}
async function newVault(password) {
  const salt = random(16);
  const kek = await deriveKey(password, salt);
  const rawVaultKey = random(32);
  const vaultKey = await crypto.subtle.importKey("raw", rawVaultKey, "AES-GCM", true, ["encrypt","decrypt"]);
  const wrapped = await aesEncrypt(kek, rawVaultKey, "PrivateVault:v1:vault-key");
  state.archive = {format:"privatevault", version:VERSION, kdf:{name:"PBKDF2-SHA256",iterations:ITERATIONS,salt:b64(salt)}, vaultKey:wrapped, entries:[]};
  state.vaultKey = vaultKey;
  state.unlocked = true;
  rawVaultKey.fill(0);
}
async function unlockVault(archive, password) {
  if (archive.format !== "privatevault" || archive.version !== VERSION || archive.kdf?.name !== "PBKDF2-SHA256" || archive.kdf.iterations !== ITERATIONS) throw new Error("Unsupported archive format or KDF parameters.");
  const kek = await deriveKey(password, un64(archive.kdf.salt));
  const raw = new Uint8Array(await aesDecrypt(kek, archive.vaultKey, "PrivateVault:v1:vault-key"));
  const key = await crypto.subtle.importKey("raw", raw, "AES-GCM", true, ["encrypt","decrypt"]);
  raw.fill(0);
  state.archive = archive; state.vaultKey = key; state.unlocked = true;
}
async function addFile(file) {\n  if (file.size > 50 * 1024 * 1024) throw new Error("Files are limited to 50 MB in this preview.");
  const fileKeyRaw = random(32);
  const fileKey = await crypto.subtle.importKey("raw", fileKeyRaw, "AES-GCM", true, ["encrypt","decrypt"]);
  const id = uuid();
  const encrypted = await aesEncrypt(fileKey, await file.arrayBuffer(), "PrivateVault:v1:file:"+id);
  const wrappedKey = await aesEncrypt(state.vaultKey, fileKeyRaw, "PrivateVault:v1:file-key:"+id);
  const metadata = await aesEncrypt(fileKey, enc.encode(JSON.stringify({name:file.name,type:file.type || "application/octet-stream",size:file.size,lastModified:file.lastModified})), "PrivateVault:v1:metadata:"+id);
  state.archive.entries.push({id,content:encrypted,wrappedKey,metadata});
  fileKeyRaw.fill(0);
}
async function listFiles() {
  const host=$("#file-list"); host.replaceChildren();
  if (!state.archive.entries.length) { host.innerHTML='<p class="empty">Your encrypted archive is empty. Add a file to begin.</p>'; return; }
  for (const entry of state.archive.entries) {
    try {
      const raw = new Uint8Array(await aesDecrypt(state.vaultKey, entry.wrappedKey, "PrivateVault:v1:file-key:"+entry.id));
      const key = await crypto.subtle.importKey("raw", raw, "AES-GCM", true, ["encrypt","decrypt"]); raw.fill(0);
      const metadata = JSON.parse(dec.decode(await aesDecrypt(key, entry.metadata, "PrivateVault:v1:metadata:"+entry.id)));
      const item=document.createElement("article"); item.className="file-row";
      const info=document.createElement("div"); const name=document.createElement("strong"); name.textContent=metadata.name;
      const detail=document.createElement("span"); detail.textContent=(metadata.size/1024).toFixed(1)+" KB · encrypted";
      info.append(name,detail);
      const download=document.createElement("button"); download.className="secondary"; download.textContent="Decrypt & download";
      download.addEventListener("click",async()=>{try{const plain=await aesDecrypt(key,entry.content,"PrivateVault:v1:file:"+entry.id);const url=URL.createObjectURL(new Blob([plain],{type:metadata.type}));const a=document.createElement("a");a.href=url;a.download=metadata.name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch{notify("Unable to decrypt this file.");}});
      item.append(info,download); host.append(item);
    } catch { notify("Archive integrity check failed. Stop using this archive."); throw new Error("Invalid encrypted entry"); }
  }
}
function notify(message){const node=state.unlocked?$("#vault-message"):$("#setup-message");if(node)node.textContent=message;}
function renderUnlocked(){ $("#setup").hidden=true; $("#vault").hidden=false; $("#vault-state").textContent=state.archive.entries.length+" encrypted item(s)"; listFiles(); }
function reset(){state.vaultKey=null;state.archive=null;state.unlocked=false;$("#vault").hidden=true;$("#setup").hidden=false;$("#password").value="";$("#confirm").value="";$("#message").textContent="";$("#file-input").value="";}
function downloadArchive(){const blob=new Blob([JSON.stringify(state.archive)],{type:"application/vnd.privatevault+json"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="privatevault-backup.pvault";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);notify("Encrypted archive exported. Keep your password safe; it cannot be reset by the service.");}
$("#create").addEventListener("click",async()=>{const p=$("#password").value;if(p.length<14){notify("Use a passphrase of at least 14 characters.");return;}if(p!==$("#confirm").value){notify("Passphrases do not match.");return;}try{await newVault(p);renderUnlocked();notify("Local vault created. Nothing has been uploaded.");}catch{notify("Could not create the vault.");}});
$("#open").addEventListener("click",()=>$("#archive-input").click());
$("#archive-input").addEventListener("change",async(e)=>{const file=e.target.files[0];if(!file)return;try{const archive=JSON.parse(await file.text());const p=$("#password").value;if(!p){notify("Enter the archive passphrase first.");return;}await unlockVault(archive,p);renderUnlocked();notify("Archive unlocked locally.");}catch{notify("Could not unlock archive. Check the passphrase and file.");}finally{e.target.value="";}});
$("#add").addEventListener("click",()=>$("#file-input").click());
$("#file-input").addEventListener("change",async(e)=>{const files=[...e.target.files];try{for(const file of files)await addFile(file);await listFiles();notify("Files encrypted in this browser. Export the archive to save a backup.");}catch{notify("Encryption failed; no upload was attempted.");}finally{e.target.value="";}});
$("#export").addEventListener("click",downloadArchive);
$("#lock").addEventListener("click",()=>{reset();notify("Vault locked. Keep your exported encrypted backup.");});
window.addEventListener("pagehide",()=>{state.vaultKey=null;state.archive=null;state.unlocked=false;});
