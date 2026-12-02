self.onmessage = function(event) {

    const samples = event.data.samples;
    const sampleRate = event.data.sampleRate;

    const frequency = autocorrelate(
        samples,
        sampleRate
    );

    self.postMessage(frequency);
};

const autocorrelate = (buffer, sampleRate) => {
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
