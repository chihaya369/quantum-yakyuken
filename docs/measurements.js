// Pre-recorded blueqat hardware run. The browser never submits a job.
window.measurements = {
  "backend": "hardware",
  "machine": "OQC Toshiko Tokyo-1",
  "qpuId": "qpu:jp:3:673b1ad43c",
  "runId": "hw_20261217_f61dddb0a8dd00fb",
  "verifyUrl": "https://mcp.blueqat.app/runs/hw_20261217_f61dddb0a8dd00fb",
  "measuredAt": "2026-12-17T11:57:02.027839+00:00",
  "circuit": "bell2x2",
  "bitOrder": [
    0,
    1,
    2,
    3
  ],
  "shots": 256,
  "request": {
    "n_qubits": 4,
    "gates": [
      {
        "gate": "h",
        "qubits": [
          0
        ]
      },
      {
        "gate": "cx",
        "qubits": [
          0,
          1
        ]
      },
      {
        "gate": "h",
        "qubits": [
          2
        ]
      },
      {
        "gate": "cx",
        "qubits": [
          2,
          3
        ]
      }
    ],
    "shots": 256
  },
  "counts": {
    "1000": 11,
    "1001": 12,
    "1010": 4,
    "1011": 19,
    "1100": 39,
    "1101": 7,
    "1110": 8,
    "1111": 47,
    "0000": 34,
    "0001": 13,
    "0010": 5,
    "0011": 39,
    "0100": 6,
    "0101": 2,
    "0110": 1,
    "0111": 9
  }
};
