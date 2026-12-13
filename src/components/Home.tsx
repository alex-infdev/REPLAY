import { useRef, useState } from 'react'
import { DiscArt, Icon, TinySignal } from './Art'

export function Home({ load, busy, error }: { load: (file?: File) => void; busy: boolean; error: string }) {
  const input = useRef<HTMLInputElement>(null)
  const [drag, setDrag] = useState(false)
  return <>
    <main className="home-main frame">
      <div className="module-strip"><span><i/> REPLAY WORKSTATION</span><span>RPL-01 <b> / </b> INPUT CONSOLE</span></div>
      <div className="home-grid">
        <section className="cover" aria-label="REPLAY, YouTube Wrapped">
          <DiscArt/>
          <div className="cover-title"><h1>REPLAY<span>.</span></h1><p>YouTube Wrapped</p></div>
        </section>
        <section className="window importer">
          <div className="titlebar"><span><Icon name="file"/> Import watch history</span><div className="window-controls" aria-hidden="true"><i>−</i><i>□</i></div></div>
          <div className="window-body">
            <input ref={input} type="file" accept=".json,application/json" hidden onChange={event => {
              const file = event.target.files?.[0]
              if (file) load(file)
              event.target.value = ''
            }}/>
            <div className={'drop-zone' + (drag ? ' drag' : '')} onDragOver={event => { event.preventDefault(); if (!busy) setDrag(true) }} onDragLeave={event => {
              if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDrag(false)
            }} onDrop={event => {
              event.preventDefault()
              setDrag(false)
              const file = event.dataTransfer.files[0]
              if (file && !busy) load(file)
            }}>
              <span className="upload-icon"><Icon name="upload"/></span>
              <h2>Select watch-history.json</h2>
              <p>Drag &amp; drop your Google Takeout file</p>
              <button className="button primary" disabled={busy} onClick={() => input.current?.click()}><Icon name="folder"/>{busy ? 'Reading history…' : 'Browse files'}</button>
            </div>
            {error && <p className="error" role="alert">{error}</p>}
            <a className="tutorial-link" href="#/import"><Icon name="help"/> How to export your history <Icon name="external"/></a>
            <div className="or-divider"><span>OR</span></div>
            <button className="button demo-button" disabled={busy} onClick={() => load()}><Icon name="play"/> Try demo <span>›</span></button>
          </div>
          <div className="window-status"><Icon name="lock"/> Processed locally. Your history stays on this device.</div>
        </section>
      </div>
      <div className="console-strip"><span><TinySignal/> <b>LOCAL PROCESSING</b></span><span className="console-technical">INPUT: JSON <b>/</b> OUTPUT: ANNUAL RETROSPECTIVE</span><span className="ready"><i/> {busy ? 'READING' : 'STANDBY'}</span></div>
    </main>
  </>
}

const groups = [
  ['Select your data', <>
    <li>Open <a href="https://takeout.google.com/" target="_blank" rel="noreferrer">Google Takeout <Icon name="external"/></a>.</li>
    <li>Select <strong>Deselect all</strong>.</li>
    <li>Enable <strong>YouTube and YouTube Music</strong>.</li>
    <li>Open <strong>All YouTube data included</strong>.</li>
    <li>Keep <strong>History</strong> selected and deselect unrelated data.</li>
    <li>Open <strong>Multiple formats</strong> and set <strong>History</strong> to <strong>JSON</strong>.</li>
  </>],
  ['Create the export', <>
    <li>Select <strong>Next step</strong>.</li>
    <li>Choose <strong>Export once</strong> and the <strong>.zip</strong> file type.</li>
    <li>Select <strong>Create export</strong>.</li>
    <li>Download and extract the ZIP once it is ready.</li>
  </>],
  ['Open the history file', <>
    <li>Find <code>Takeout/YouTube and YouTube Music/history/watch-history.json</code>.</li>
    <li>Open <strong>watch-history.json</strong> in REPLAY.</li>
  </>],
] as const

export function Tutorial() {
  return <main className="frame inner-page">
    <div className="module-strip"><span><i/> IMPORT MANUAL</span><a href="#/"><Icon name="back"/> Back to input</a></div>
    <div className="page-heading"><h1>Export your history</h1><Icon name="file"/></div>
    <div className="tutorial-grid">
      <div>{groups.map(([title, steps], i) => <section className="manual-step" key={title}><h2>{title}</h2><ol start={[1, 7, 11][i]}>{steps}</ol></section>)}</div>
      <aside className="window manual-tree"><div className="titlebar"><span><Icon name="folder"/> Archive contents</span></div><div className="tree"><span>└ Takeout</span><span>　└ YouTube and YouTube Music</span><span>　　└ history</span><strong>　　　└ watch-history.json</strong></div>
      <p>Menu and folder names can vary by language and Takeout version. Look for the watch history JSON inside the extracted YouTube folder.</p><p>The export may contain only the history Google currently retains.</p></aside>
    </div>
  </main>
}
