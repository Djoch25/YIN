let frequency = -1;

const cnv = document.createElement("canvas");
const ctx = cnv.getContext("2d");
cnv.width = 200;
cnv.height = 200;
ctx.font = "50px Arial";

document.body.appendChild(cnv);

const btn = document.createElement("button");
btn.textContent = "START MIC";
btn.addEventListener("click", () => {
    startMic().then(loop);
    btn.remove();
});

document.body.appendChild(btn);

const loop = () => {
    requestAnimationFrame(loop);

    ctx.clearRect(0, 0, cnv.width, cnv.height);
    ctx.fillText(Math.floor(frequency * 100) / 100, 50, 60);
}

const startMic = async() => {
    const stream = await navigator.mediaDevices.getUserMedia({audio: true});
    const audioContext = new AudioContext();
    const sampleRate = audioContext.sampleRate;
    const source = audioContext.createMediaStreamSource(stream);
    const processor = audioContext.createScriptProcessor(2048, 1, 1);

    source.connect(processor);

    processor.onaudioprocess = (event) => {
        const buffer = event.inputBuffer.getChannelData(0);

        frequency = yin(buffer, sampleRate, 1000, 0.1).frequency;
    }
}

const yin = (buffer, sampleRate, maxLag, threshold = 0.1) => {
    const len = buffer.length;

    // 1. Difference Function
    const df = new Float32Array(maxLag + 1);

    for (let tau = 0; tau <= maxLag; tau++) {
        let sum = 0;

        for (let i = 0; i < len - tau; i++) {
            const diff = (buffer[i] - buffer[i + tau]);
            sum += diff * diff;
        }

        df[tau] = sum;
    }

    // 2. CMNDF
    const cmndf = new Float32Array(maxLag + 1);
    cmndf[0] = 1;

    let runningSum = 0;

    for (let tau = 1; tau <= maxLag; tau++) {
        runningSum += df[tau];

        cmndf[tau] = runningSum === 0 ? 1 : (df[tau] * tau) / runningSum;
    }

    // 3. Absolute threshold
    let tau = -1;

    for (let i = 2; i <= maxLag; i++) {
        if (cmndf[i] < threshold) {

            // cerca il minimo locale
            while (i + 1 <= maxLag && cmndf[i + 1] < cmndf[i]) {
                i++;
            }

            tau = i;
            break;
        }
    }

    if (tau === -1) {
        return {
            frequency: -1,
            confidence: -1
        }
    }

    // 4. Interpolazione parabolica
    let betterTau = tau;

    if (tau > 0 && tau < maxLag) {
        const s0 = cmndf[tau - 1];
        const s1 = cmndf[tau];
        const s2 = cmndf[tau + 1];

        const denominator = 2 * (2 * s1 - s2 - s0);

        if (Math.abs(denominator) > 1e-12) {
            betterTau += (s2 - s0) / denominator;
        }
    }

    // 5. Frequenza fondamentale
    const frequency = sampleRate / betterTau;

    return {
        frequency,
        confidence: 1 - cmndf[tau],
    };
}
