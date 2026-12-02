var audioContext = null;
var isPlaying = false;
var sourceNode = null;
var analyser = null;
var theBuffer = null;
var DEBUGCANVAS = null;
var mediaStreamSource = null;
var detectorElem, 
    canvasElem,
    waveCanvas,
    pitchElem,
    noteElem,
    detuneElem,
    detuneAmount;

function startPitchDetect() {   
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

var rafID = null;
var tracks = null;
var buflen = 2048;
var buf = new Float32Array( buflen );

const autoCorrelate = (buffer, sampleRate) => {
    const len = buffer.length;

    let r1 = 0;
    let r2 = len - 1;
    const threshold = 0.2;
    const halfLen = len / 2;

    for (let i = 0; i < halfLen; i++) {
        if (Math.abs(buffer[i]) < threshold) {
            r1 = i;
            break;
        }
    }

    for (let i = 1; i < halfLen; i++) {
        if (Math.abs(buffer[len - i]) < threshold) {
            r2 = len - i;
            break;
        }
    }

    const newBuffer = buffer.slice(r1, r2);
    const newLen = newBuffer.length;

    const c = new Float32Array(newLen).fill(0);

    for (let i = 0; i < newLen; i++) {
        for (let j = 0; j < newLen - i; j++) {
            c[i] += newBuffer[j] * newBuffer[j + i];
        }
    }

    let d = 0;

    while(c[d] > c[d + 1]) {
        d++;
    }

    let maxVal = -1;
    let maxPos = -1;

    for (let i = d; i < newLen; i++) {
        if (c[i] > maxVal) {
            maxVal = c[i];
            maxPos = i;
        }
    }

    let T0 = maxPos;

    const x1 = c[T0 - 1];
    const x2 = c[T0];
    const x3 = c[T0 + 1];
    const a = (x1 + x3 - 2 * x2) / 2;
    const b = (x3 - x1) / 2;

    if (a !== 0) {
        T0 -= b / (2 * a); 
    }

    return sampleRate / T0;
}

function updatePitch( time ) {
    var cycles = new Array;
    analyser.getFloatTimeDomainData( buf );
    var ac = autoCorrelate( buf, audioContext.sampleRate );
    var midi = Math.log2(ac / 440) * 12 + 69;
    btn.textContent = Math.round(midi) + "  " + Math.round(ac);

    if (!window.requestAnimationFrame)
        window.requestAnimationFrame = window.webkitRequestAnimationFrame;
    rafID = window.requestAnimationFrame( updatePitch );
}

const btn = document.createElement("button");
btn.textContent = "START";
document.body.appendChild(btn);

btn.addEventListener("click", () => {
    audioContext = new AudioContext();

    startPitchDetect();
});
