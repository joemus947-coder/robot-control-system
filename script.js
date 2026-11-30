
let socket = null;
let speed = 150;

const connectBtn = document.getElementById("connectBtn");
const dot = document.getElementById("dot");
const connectionText = document.getElementById("connectionText");

function updateConnection(connected) {
    dot.classList.toggle("connected", connected);
    connectionText.textContent = connected ? "Connected" : "Disconnected";
    document.getElementById("connectionStatus").textContent =
        connected ? "Online" : "Offline";
    connectBtn.textContent = connected ? "Disconnect Robot" : "Connect Robot";
}

connectBtn.addEventListener("click", () => {
    if (socket && socket.readyState === WebSocket.OPEN) {
        socket.close();
        return;
    }

    socket = new WebSocket("ws://192.168.4.1/ws");

    socket.onopen = () => {
        updateConnection(true);
        console.log("ESP32 connected");
    };

    socket.onmessage = (event) => {
        try {
            const data = JSON.parse(event.data);

            if (Array.isArray(data.sensors)) {
                data.sensors.slice(0, 5).forEach((value, index) => {
                    document.getElementById("ir" + index).textContent = value;
                });

                const active = data.sensors.filter(v => Number(v) === 1).length;
                document.getElementById("sensorCount").textContent =
                    active + " / 5";
            }

            if (data.status) {
                document.getElementById("robotStatus").textContent = data.status;
            }
        } catch (error) {
            console.error("Invalid robot data", error);
        }
    };

    socket.onclose = () => updateConnection(false);
    socket.onerror = () => updateConnection(false);
});

function sendCommand(command) {
    if (!socket || socket.readyState !== WebSocket.OPEN) {
        console.warn("Robot is not connected");
        return;
    }

    socket.send(JSON.stringify({
        command: command,
        speed: speed
    }));

    document.getElementById("robotStatus").textContent =
        command === "stop" ? "Stopped" : command.toUpperCase();
}

document.querySelectorAll(".move").forEach(button => {
    const command = button.dataset.command;

    button.addEventListener("pointerdown", (event) => {
        event.preventDefault();
        sendCommand(command);
    });

    const stopMovement = () => {
        if (command !== "stop") sendCommand("stop");
    };

    button.addEventListener("pointerup", stopMovement);
    button.addEventListener("pointerleave", stopMovement);
    button.addEventListener("pointercancel", stopMovement);
});

document.getElementById("speedSlider").addEventListener("input", (event) => {
    speed = Number(event.target.value);
    document.getElementById("speedValue").textContent = speed;
});

document.getElementById("emergencyBtn").addEventListener("click", () => {
    sendCommand("stop");
    document.getElementById("robotStatus").textContent = "EMERGENCY STOP";
});

window.addEventListener("blur", () => {
    sendCommand("stop");
});
