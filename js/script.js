
console.log("SCRIPT LOADED");

const ws = WaveSurfer.create({
  container:'#waveform',
  height:150,
  waveColor:'#90a4ae',
  progressColor:'#2962ff'
});

const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
let soundTouch=null, simpleFilter=null, scriptNode=null;

const playlist = [{"title": "Leçon 5-Let's groove-Arnaud Martin.mp3", "file": "assets/Leçon 5-Let's groove-Arnaud Martin.mp3"}, {"title": "Leçon 3-Sur la ligne de départ duo V2.mp3", "file": "assets/Leçon 3-Sur la ligne de départ duo V2.mp3"}, {"title": "Leçon 7-Dis sonnes duos croches .mp3", "file": "assets/Leçon 7-Dis sonnes duos croches .mp3"}, {"title": "Leçon 3-Rock sur le do VCQ.m4a", "file": "assets/Leçon 3-Rock sur le do VCQ.m4a"}, {"title": "Leçon 4-Funky mix V2.m4a", "file": "assets/Leçon 4-Funky mix V2.m4a"}, {"title": "Leçon 2-Trois notes à deux VCQ.mp3", "file": "assets/Leçon 2-Trois notes à deux VCQ.mp3"}, {"title": "Leçon 2-Mon premier concert VCQ.m4a", "file": "assets/Leçon 2-Mon premier concert VCQ.m4a"}, {"title": "Leçon 6-Zouk cuivré VCQ.mp3", "file": "assets/Leçon 6-Zouk cuivré VCQ.mp3"}, {"title": "Leçon 5-Récap VCQ.mp3", "file": "assets/Leçon 5-Récap VCQ.mp3"}, {"title": "Leçon 6-Berceuse-Valse V2.mp3", "file": "assets/Leçon 6-Berceuse-Valse V2.mp3"}];
console.log("Playlist:", playlist);

const playlistDiv=document.getElementById("playlist");

// bouton play par piste
playlist.forEach((t,i)=>{
  let row=document.createElement("div");
  row.className="playlist-item";

  let name=document.createElement("span");
  name.textContent=t.title;

  let playBtn=document.createElement("button");
  playBtn.textContent="▶️";
  playBtn.className="btn small";
  playBtn.onclick=(e)=>{e.stopPropagation(); loadTrack(i,true);};

  row.appendChild(name);
  row.appendChild(playBtn);
  playlistDiv.appendChild(row);
});

// MONO CONVERSION
function toMonoBuffer(buffer){
  let length=buffer.length;
  let out=audioCtx.createBuffer(1,length,buffer.sampleRate);
  let ch=out.getChannelData(0);

  if(buffer.numberOfChannels===1){
    ch.set(buffer.getChannelData(0));
  } else {
    let L=buffer.getChannelData(0);
    let R=buffer.getChannelData(1);
    for(let i=0;i<length;i++) ch[i]=(L[i]+R[i])*0.5;
  }
  return out;
}

async function loadTrack(i, autoplay=false){
  console.log("Loading:", playlist[i].file);
  stopPlayback();

  const resp=await fetch(playlist[i].file);
  const buf=await resp.arrayBuffer();
  const decoded=await audioCtx.decodeAudioData(buf);

  const mono = toMonoBuffer(decoded);

  ws.load(playlist[i].file);

  soundTouch=new soundtouch.SoundTouch(mono.sampleRate);
  soundTouch.tempo=parseFloat(speedSlider.value);
  soundTouch.pitchSemitones=parseInt(pitchSlider.value);

  const bufferSource=new soundtouch.BufferSource(soundTouch, mono);
  simpleFilter=new soundtouch.SimpleFilter(bufferSource, soundTouch);

  scriptNode=audioCtx.createScriptProcessor(2048,1,1);
  scriptNode.connect(audioCtx.destination);

  scriptNode.onaudioprocess=e=>{
    if(!simpleFilter)return;
    const out=e.outputBuffer.getChannelData(0);
    const samples=simpleFilter.extract(2048);
    if(!samples||samples.length===0) stopPlayback();
    else out.set(samples);
  };

  if(autoplay) play();
}

async function play(){
  console.log("PLAY");
  if(audioCtx.state==="suspended") await audioCtx.resume();
  if(!scriptNode) loadTrack(0,true);
}

function pause(){ audioCtx.suspend(); }
function stopPlayback(){
  if(scriptNode){
    try{scriptNode.disconnect();}catch(e){}
    scriptNode=null;
  }
  simpleFilter=null; soundTouch=null;
}

// buttons
document.getElementById("playBtn").onclick=play;
document.getElementById("pauseBtn").onclick=pause;
document.getElementById("stopBtn").onclick=stopPlayback;

// sliders
speedSlider.oninput=()=>{speedVal.textContent=parseFloat(speedSlider.value).toFixed(2); if(soundTouch) soundTouch.tempo=parseFloat(speedSlider.value);};
pitchSlider.oninput=()=>{pitchVal.textContent=parseInt(pitchSlider.value); if(soundTouch) soundTouch.pitchSemitones=parseInt(pitchSlider.value);};
