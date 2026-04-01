import { useState } from "react";
import toast, { Toaster } from "react-hot-toast";
import "./App.css";

const API = "http://localhost:8000";

function ProgressBar({ value }) {
  return (
    <div className="progress-wrap">
      <div className="progress-bar" style={{ width: `${value}%` }} />
      <span>{value}%</span>
    </div>
  );
}

function EncodeTab() {
  const [video, setVideo] = useState(null);
  const [file, setFile] = useState(null);
  const [password, setPassword] = useState("");
  const [progress, setProgress] = useState(0);
  const [loading, setLoading] = useState(false);

  async function pollProgress() {
    const iv = setInterval(async () => {
      const r = await fetch(`${API}/progress/encode`);
      const d = await r.json();
      setProgress(d.progress);
      if (d.progress >= 100) clearInterval(iv);
    }, 500);
    return iv;
  }

  async function handleEncode() {
    if (!video || !file || !password) return toast.error("Fill all fields");
    setLoading(true);
    setProgress(0);
    const iv = await pollProgress();
    const fd = new FormData();
    fd.append("video", video);
    fd.append("file", file);
    fd.append("password", password);
    try {
      const res = await fetch(`${API}/encode`, { method: "POST", body: fd });
      if (!res.ok) {
        const e = await res.json();
        throw new Error(e.detail);
      }
      clearInterval(iv);
      setProgress(100);
      const blob = await res.blob();
      const cd = res.headers.get("Content-Disposition");
      const name = cd?.match(/filename="(.+)"/)?.[1] || "stego.mkv";
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = name; a.click();
      URL.revokeObjectURL(url);
      toast.success("Encoded and downloaded!");
    } catch (e) {
      clearInterval(iv);
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="tab-content">
      <label>Cover Video</label>
      <input type="file" accept="video/*" onChange={e => setVideo(e.target.files[0])} />
      <label>Secret File</label>
      <input type="file" onChange={e => setFile(e.target.files[0])} />
      <label>Password</label>
      <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Enter password" />
      <button onClick={handleEncode} disabled={loading}>
        {loading ? "Encoding…" : "Encode"}
      </button>
      {loading && <ProgressBar value={progress} />}
    </div>
  );
}

function DecodeTab() {
  const [stegoVideo, setStegoVideo] = useState(null);
  const [password, setPassword] = useState("");
  const [progress, setProgress] = useState(0);
  const [loading, setLoading] = useState(false);

  async function pollProgress() {
    const iv = setInterval(async () => {
      const r = await fetch(`${API}/progress/decode`);
      const d = await r.json();
      setProgress(d.progress);
      if (d.progress >= 100) clearInterval(iv);
    }, 500);
    return iv;
  }

  async function handleDecode() {
    if (!stegoVideo || !password) return toast.error("Fill all fields");
    setLoading(true);
    setProgress(0);
    const iv = await pollProgress();
    const fd = new FormData();
    fd.append("stego_video", stegoVideo);
    fd.append("password", password);
    try {
      const res = await fetch(`${API}/decode`, { method: "POST", body: fd });
      if (!res.ok) {
        const e = await res.json();
        throw new Error(e.detail);
      }
      clearInterval(iv);
      setProgress(100);
      const blob = await res.blob();
      const cd = res.headers.get("Content-Disposition");
      const name = cd?.match(/filename="(.+)"/)?.[1] || "recovered_file";
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = name; a.click();
      URL.revokeObjectURL(url);
      toast.success("File recovered and downloaded!");
    } catch (e) {
      clearInterval(iv);
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="tab-content">
      <label>Stego Video</label>
      <input type="file" accept="video/*" onChange={e => setStegoVideo(e.target.files[0])} />
      <label>Password</label>
      <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Enter password" />
      <button onClick={handleDecode} disabled={loading}>
        {loading ? "Decoding…" : "Decode"}
      </button>
      {loading && <ProgressBar value={progress} />}
    </div>
  );
}

export default function App() {
  const [tab, setTab] = useState("encode");
  return (
    <div className="app">
      <Toaster position="top-right" />
      <h1>Video Steganography</h1>
      <div className="tabs">
        <button className={tab === "encode" ? "active" : ""} onClick={() => setTab("encode")}>Encode</button>
        <button className={tab === "decode" ? "active" : ""} onClick={() => setTab("decode")}>Decode</button>
      </div>
      {tab === "encode" ? <EncodeTab /> : <DecodeTab />}
    </div>
  );
}
