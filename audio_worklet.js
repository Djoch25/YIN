class PitchProcessor extends AudioWorkletProcessor {

    constructor() {
        super();

        this.bufferSize = 2048;
        this.buffer = new Float32Array(this.bufferSize);
        this.index = 0;

        this.maxLag = 1000;
    }


    process(inputs) {
       const input = inputs[0];

        if (!input || input.length === 0 || this.maxLag === -1) {
            return true;
        }

        const samples = input[0]; //questo contiene solo 128 campioni

        if (!samples) {
            return true;
        }

        for (let i = 0; i < samples.length; i++) {

            this.buffer[this.index] = samples[i];
            this.index++;


            if (this.index >= this.bufferSize) {
                const frequency = autocorrelate(this.buffer, sampleRate);
                
                this.port.postMessage(frequency);

                this.index = 0;
            }
        }
      
        return true;
    }
}

registerProcessor("audio_worklet", PitchProcessor);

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
