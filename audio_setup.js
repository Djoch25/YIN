let audioContext = null;
let isPlaying = false;
let sourceNode = null;
let analyser = null;
let theBuffer = null;
let DEBUGCANVAS = null;
let mediaStreamSource = null;
let detectorElem, 
    canvasElem,
    waveCanvas,
    pitchElem,
    noteElem,
    detuneElem,
    detuneAmount;

const startPitchDetect = () => {   
    navigator.mediaDevices.getUserMedia(
    {
        "audio": {
            "mandatory": {
                "googEchoCancellation": "false",
                "googAutoGainControl": "false",
                "googNoiseSuppression": "false",
                "googHighpassFilter": "false"
            },
            "optional": []
        },
    }).then((stream) => {
        mediaStreamSource = audioContext.createMediaStreamSource(stream);

        analyser = audioContext.createAnalyser();
        analyser.fftSize = 2048;
        mediaStreamSource.connect( analyser );
        updatePitch();
    }).catch((err) => {
        console.error(`${err.name}: ${err.message}`);
        alert('Stream generation failed.');
    });
}

let rafID = null;
let tracks = null;
const buflen = 2048;
const buf = new Float32Array( buflen );


const worker = new Worker("./audio-worker.js");
let workerBusy = false;
let lastFrequency = -1;

worker.onmessage = (event) => {
    workerBusy = false;

    const ac = event.data;

    if (ac > 0) {
        const midi = Math.log2(ac / 440) * 12 + 69;
        btn.textContent = Math.round(midi) + "  " + Math.round(ac);
    }
};

const updatePitch = () => {

    analyser.getFloatTimeDomainData(buf);

    // Non inviare nuovi dati se il Worker sta ancora lavorando
    if (!workerBusy) {

        workerBusy = true;

        // Copia i campioni: non trasferire direttamente buf.buffer!
        const samples = new Float32Array(buf);

        worker.postMessage(
            {
                samples: samples,
                sampleRate: audioContext.sampleRate
            },
            [samples.buffer]
        );
    }

    rafID = requestAnimationFrame(updatePitch);
};

const btn = document.createElement("button");
btn.textContent = "START";
document.body.appendChild(btn);

btn.addEventListener("click", () => {
    audioContext = new AudioContext();

    startPitchDetect();
});
