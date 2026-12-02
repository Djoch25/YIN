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
