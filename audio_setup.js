let audioContext = null;
let mediaStream = null;
let mediaStreamSource = null;
let workletNode = null;

const btn = document.createElement("button");
btn.textContent = "START";
document.body.appendChild(btn);

btn.addEventListener("click", async () => {

    try {

        // Creazione AudioContext
        audioContext = new AudioContext();

        await audioContext.audioWorklet.addModule(
            "audio_worklet.js"
        );

        // Richiesta microfono
        mediaStream = await navigator.mediaDevices.getUserMedia({
            audio: true
        });

        // Creazione sorgente audio
        mediaStreamSource =
            audioContext.createMediaStreamSource(mediaStream);

        // Creazione AudioWorkletNode
        workletNode = new AudioWorkletNode(
            audioContext,
            "audio_worklet"
        );

        // Ricezione frequenza calcolata
        workletNode.port.onmessage = (event) => {

            const frequency = event.data;

            if (frequency > 0) {

                const midi = Math.round(
                    69 + 12 * Math.log2(frequency / 440)
                );

                btn.textContent = midi + "  " +
                    Math.round(frequency) + " Hz";
            }
        };

        // Collegamento dei nodi
        mediaStreamSource.connect(workletNode);

        // Mantiene attivo il processamento senza riprodurre
        // il microfono dagli altoparlanti
        workletNode.connect(audioContext.destination);

        btn.textContent = "Listening...";

    } catch (err) {

        console.error(err);
        btn.textContent = "ERROR";

    }

});
