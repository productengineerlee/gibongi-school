/**
 * 발음 평가 시험 도구: node scripts/try-pronunciation.mjs → http://127.0.0.1:3018
 * 이 컴퓨터에서만 열리고, 사이트에는 들어가지 않는다. 배경: plan/english-app-plan.md 07장
 *
 * .env.local에 두 줄이 있어야 한다 (키는 채팅이나 커밋에 넣지 않는다).
 *   AZURE_SPEECH_KEY=...
 *   AZURE_SPEECH_ENDPOINT=https://<리소스 이름>.cognitiveservices.azure.com
 * 녹음은 평가하려고 Azure로 보낼 뿐, 파일로 남기지 않는다.
 */
import { createServer } from "node:http";
import { existsSync } from "node:fs";
import { createJiti } from "jiti";

const PORT = 3018;
const ORIGIN = `http://127.0.0.1:${PORT}`;
/** 16kHz 16비트 모노로 15초 */
const MAX_BYTES = 16000 * 2 * 15 + 44;

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const key = process.env.AZURE_SPEECH_KEY?.trim();
const endpoint = process.env.AZURE_SPEECH_ENDPOINT?.trim().replace(/\/+$/, "");
if (!key || !endpoint) {
  console.error(".env.local에 AZURE_SPEECH_KEY와 AZURE_SPEECH_ENDPOINT를 넣어 주세요.");
  process.exit(1);
}
// 주소를 잘못 적어 키가 다른 곳으로 가는 일을 막는다.
if (!/^https:\/\/[a-z0-9-]+\.cognitiveservices\.azure\.com$/i.test(endpoint)) {
  console.error("AZURE_SPEECH_ENDPOINT는 https://<리소스 이름>.cognitiveservices.azure.com 모양이어야 해요.");
  process.exit(1);
}

const jiti = createJiti(import.meta.url, { alias: { "@": process.cwd() } });
const { ENGLISH_WORDS } = await jiti.import("../content/english/words.ts");
const { READ_WORDS } = await jiti.import("../content/english/phonics.ts");
const TEXTS = [...new Set([...READ_WORDS, ...ENGLISH_WORDS].flatMap((w) => [w.id, w.sentence]))];

const ERRORS = { 400: "Azure가 녹음이나 설정을 받지 않았어요.", 401: "키나 주소가 맞지 않아요.", 403: "키나 주소가 맞지 않아요.", 404: "주소가 맞지 않아요.", 429: "무료 분량을 다 썼거나 너무 자주 보냈어요." };

async function assess(text, wav) {
  const basic = { ReferenceText: text, GradingSystem: "HundredMark", Granularity: "Phoneme", Dimension: "Comprehensive" };
  const send = (config) =>
    fetch(`${endpoint}/stt/speech/recognition/conversation/cognitiveservices/v1?language=en-US&format=detailed`, {
      method: "POST",
      headers: {
        "Ocp-Apim-Subscription-Key": key,
        "Content-Type": "audio/wav; codecs=audio/pcm; samplerate=16000",
        Accept: "application/json",
        "Pronunciation-Assessment": Buffer.from(JSON.stringify(config)).toString("base64"),
      },
      body: wav,
      redirect: "error",
      signal: AbortSignal.timeout(15_000),
    });
  // 발음 기호와 '무슨 소리로 들렸는지'는 REST 문서의 표에 없는 설정이라, 거절하면 빼고 다시 보낸다.
  let res = await send({ ...basic, PhonemeAlphabet: "IPA", NBestPhonemeCount: 3 });
  if (res.status === 400) res = await send(basic);
  if (!res.ok) return { error: `${ERRORS[res.status] ?? "Azure가 답하지 못했어요."} (${res.status})` };
  return read(await res.json());
}

/** 문서마다 점수가 바로 있기도 하고 PronunciationAssessment 안에 있기도 해서 둘 다 읽는다. */
const score = (x) => x?.PronunciationAssessment ?? x ?? {};
function read(r) {
  const best = r.NBest?.[0];
  if (!best || ![0, "Success"].includes(r.RecognitionStatus)) return { heard: "", status: String(r.RecognitionStatus), accuracy: null, words: [] };
  return {
    heard: best.Display ?? best.Lexical ?? "",
    status: "Success",
    accuracy: score(best).AccuracyScore ?? null,
    words: (best.Words ?? []).map((w) => ({
      word: w.Word,
      accuracy: score(w).AccuracyScore ?? null,
      error: score(w).ErrorType ?? "None",
      phonemes: (w.Phonemes ?? []).map((p) => ({ name: p.Phoneme ?? "", accuracy: score(p).AccuracyScore ?? null, heard: score(p).NBestPhonemes?.[0]?.Phoneme ?? "" })),
    })),
  };
}

const PAGE = `<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>발음 평가 시험</title>
<style>body{font:16px/1.6 system-ui,sans-serif;max-width:860px;margin:24px auto;padding:0 16px;color:#1c2430;background:#fff}button,select,input{font:inherit;padding:8px 12px}#go{font-size:20px;padding:12px 24px}table{border-collapse:collapse;width:100%;margin-top:16px}td,th{border:1px solid #cbd3dc;padding:6px 8px;text-align:left;vertical-align:top}.row{display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin:12px 0}</style>
<h1>발음 평가 시험</h1>
<p>녹음은 평가하려고 Azure(마이크로소프트)로 보내요. 이 도구는 녹음을 저장하지 않아요. 결과표는 이 창을 닫으면 사라져요.</p>
<label class="row"><input type="checkbox" id="ok"> 말하는 사람의 목소리를 Azure로 보내는 데 동의해요 (아이면 부모님이)</label>
<div class="row"><label>말할 것 <input id="text" list="texts" value="cat" size="30"></label><datalist id="texts"></datalist>
<label>말하는 사람 <select id="who"><option>아이<option>어른</select></label>
<label>일부러 <select id="how"><option>바르게<option>틀리게</select></label></div>
<div class="row"><button id="go" disabled>🎤 녹음 시작</button><button id="copy">결과표 복사</button><span id="msg" role="status"></span></div>
<table><thead><tr><th>말할 것<th>사람<th>일부러<th>들린 말<th>정확도<th>소리마다 (들린 소리)<th>내 귀에는</thead><tbody id="rows"></tbody></table>
<script>
const $=id=>document.getElementById(id);let rec=null;
fetch("/texts").then(r=>r.json()).then(ts=>$("texts").append(...ts.map(t=>Object.assign(document.createElement("option"),{value:t}))));
$("ok").onchange=()=>{$("go").disabled=!$("ok").checked};
$("go").onclick=()=>rec?stop():start();
async function start(){
  if(!$("text").value.trim())return $("msg").textContent="말할 것을 적어 주세요.";
  $("go").disabled=true;
  try{
    const stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1}});
    const media=new MediaRecorder(stream),chunks=[];
    media.ondataavailable=e=>chunks.push(e.data);
    media.onstop=()=>{stream.getTracks().forEach(t=>t.stop());send(new Blob(chunks))};
    media.start();rec={media,timer:setTimeout(stop,10000)};
    $("go").textContent="⏹ 다 말했어요";$("msg").textContent="듣고 있어요… (최대 10초)";
  }catch{$("msg").textContent="마이크를 쓸 수 없어요."}
  $("go").disabled=!$("ok").checked;
}
function stop(){if(!rec)return;clearTimeout(rec.timer);const m=rec.media;rec=null;$("go").disabled=true;$("go").textContent="🎤 녹음 시작";m.stop()}
async function wav(blob){
  const ctx=new AudioContext(),src=await ctx.decodeAudioData(await blob.arrayBuffer());ctx.close();
  const off=new OfflineAudioContext(1,Math.ceil(src.duration*16000),16000),n=off.createBufferSource();n.buffer=src;n.connect(off.destination);n.start();
  const pcm=(await off.startRendering()).getChannelData(0),v=new DataView(new ArrayBuffer(44+pcm.length*2));
  const s=(o,t)=>[...t].forEach((c,i)=>v.setUint8(o+i,c.charCodeAt(0)));
  s(0,"RIFF");v.setUint32(4,36+pcm.length*2,true);s(8,"WAVEfmt ");v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,16000,true);v.setUint32(28,32000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);s(36,"data");v.setUint32(40,pcm.length*2,true);
  pcm.forEach((x,i)=>v.setInt16(44+i*2,Math.max(-1,Math.min(1,x))*32767,true));return v.buffer;
}
async function send(blob){
  $("msg").textContent="평가하고 있어요…";const text=$("text").value.trim(),t0=performance.now();
  try{
    const r=await(await fetch("/assess?text="+encodeURIComponent(text),{method:"POST",headers:{"Content-Type":"audio/wav"},body:await wav(blob)})).json();
    if(r.error)$("msg").textContent=r.error;
    else{
      $("msg").textContent=((performance.now()-t0)/1000).toFixed(1)+"초 걸렸어요.";
      const num=x=>x===null?"-":Math.round(x),sounds=r.words.map(w=>w.word+" "+num(w.accuracy)+(w.error!=="None"?" "+w.error:"")+": "+w.phonemes.map(p=>(p.name||"?")+" "+num(p.accuracy)+(p.heard&&p.heard!==p.name?"("+p.heard+")":"")).join(", ")).join(" / ");
      const tr=document.createElement("tr");
      for(const c of[text,$("who").value,$("how").value,r.heard||"못 들음 "+r.status,num(r.accuracy),sounds]){const td=document.createElement("td");td.textContent=c;tr.append(td)}
      const td=document.createElement("td"),sel=document.createElement("select");for(const o of["-","좋음","비슷함","다름"])sel.append(new Option(o));td.append(sel);tr.append(td);$("rows").prepend(tr);
    }
  }catch{$("msg").textContent="평가하지 못했어요. 다시 해 봐요."}
  $("go").disabled=!$("ok").checked;
}
$("copy").onclick=async()=>{const t=[...document.querySelectorAll("tr")].map(r=>[...r.children].map(c=>c.querySelector("select")?.value??c.textContent).join("\\t")).join("\\n");await navigator.clipboard.writeText(t);$("msg").textContent="복사했어요."};
</script></html>`;

createServer(async (req, res) => {
  const json = (status, body) => res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }).end(JSON.stringify(body));
  // 다른 사이트가 이 도구를 거쳐 키를 쓰지 못하게 한다.
  if (req.headers.host !== `127.0.0.1:${PORT}`) return json(403, { error: `${ORIGIN} 으로 열어 주세요.` });
  const url = new URL(req.url, ORIGIN);
  if (req.method === "GET" && url.pathname === "/") return res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }).end(PAGE);
  if (req.method === "GET" && url.pathname === "/texts") return json(200, TEXTS);
  if (req.method !== "POST" || url.pathname !== "/assess") return json(404, { error: "없는 주소예요." });
  if (req.headers.origin !== ORIGIN || req.headers["content-type"] !== "audio/wav") return json(403, { error: "이 화면에서만 쓸 수 있어요." });
  const text = (url.searchParams.get("text") ?? "").trim();
  if (!/^[A-Za-z][A-Za-z ,.!?'’-]{0,99}$/.test(text)) return json(400, { error: "영어 단어나 짧은 문장을 적어 주세요." });
  try {
    const parts = [];
    let size = 0;
    for await (const c of req) {
      size += c.length;
      if (size > MAX_BYTES) return json(413, { error: "녹음이 너무 길어요." });
      parts.push(c);
    }
    json(200, await assess(text, Buffer.concat(parts)));
  } catch (e) {
    console.error(e.name, e.cause?.code ?? "");
    json(200, { error: "Azure에 연결하지 못했어요. 주소와 인터넷을 확인해 주세요." });
  }
}).listen(PORT, "127.0.0.1", () => console.log(`발음 평가 시험: ${ORIGIN} (끝내려면 Ctrl+C)`));
