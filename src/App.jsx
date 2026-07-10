import { useCallback, useEffect, useRef, useState } from 'react'
import * as Tone from 'tone'
import './App.css'

const WHITE_KEYS = ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5']
const BLACK_MAP = { C4: 'C#4', D4: 'D#4', F4: 'F#4', G4: 'G#4', A4: 'A#4' }

const KEY_TO_NOTE = {
  a: 'C4',
  w: 'C#4',
  s: 'D4',
  e: 'D#4',
  d: 'E4',
  f: 'F4',
  r: 'F#4',
  g: 'G4',
  t: 'G#4',
  h: 'A4',
  y: 'A#4',
  j: 'B4',
  k: 'C5',
}

function App() {
  const [activeNotes, setActiveNotes] = useState(new Set())
  const [ready, setReady] = useState(false)
  const [bursts, setBursts] = useState([])
  const synthRef = useRef(null)
  const pressedRef = useRef(new Set())

  const ensureAudio = useCallback(async () => {
    if (synthRef.current) {
      setReady(true)
      return
    }

    await Tone.start()
    const synth = new Tone.PolySynth(Tone.Synth, {
      polyphony: 32,
      volume: -6,
      envelope: {
        attack: 0.01,
        decay: 0.2,
        sustain: 0.7,
        release: 1.5,
      },
    }).toDestination()

    synthRef.current = synth
    setReady(true)
  }, [])

  const createBurst = useCallback((x = 50, y = 72) => {
    const burst = {
      id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      x,
      y,
      symbol: ['♪', '♩', '♫', '✦'][Math.floor(Math.random() * 4)],
      driftX: (Math.random() - 0.5) * 90,
      driftY: 70 + Math.random() * 70,
      scale: 0.8 + Math.random() * 0.7,
    }

    setBursts((prev) => [...prev, burst])
    window.setTimeout(() => {
      setBursts((prev) => prev.filter((item) => item.id !== burst.id))
    }, 950)
  }, [])

  const activateNote = useCallback((note, x = 50, y = 72) => {
    if (!note) return

    createBurst(x, y)
    void ensureAudio()

    if (pressedRef.current.has(note)) return

    pressedRef.current.add(note)
    setActiveNotes((prev) => new Set(prev).add(note))
    synthRef.current?.triggerAttack(note)
  }, [createBurst, ensureAudio])

  const deactivateNote = useCallback((note) => {
    if (!note) return

    pressedRef.current.delete(note)
    setActiveNotes((prev) => {
      const next = new Set(prev)
      next.delete(note)
      return next
    })
    synthRef.current?.triggerRelease(note)
  }, [])

  useEffect(() => {
    const onKeyDown = (event) => {
      const note = KEY_TO_NOTE[event.key.toLowerCase()]
      if (!note || event.repeat) return

      event.preventDefault()
      activateNote(note)
    }

    const onKeyUp = (event) => {
      const note = KEY_TO_NOTE[event.key.toLowerCase()]
      if (!note) return

      event.preventDefault()
      deactivateNote(note)
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)

    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [activateNote, deactivateNote])

  useEffect(() => () => {
    synthRef.current?.dispose()
  }, [])

  return (
    <div className="appRoot">
      <div className="scene">
        <div className="header">
          <div>
            <p className="eyebrow">Live synth piano</p>
            <h1>Virtual Piano</h1>
            <p className="subtitle">Tap or click the keys, or play with A–K and W–Y.</p>
          </div>
          <div className={`status ${ready ? 'ready' : 'warming'}`}>
            <span className="dot" />
            {ready ? 'Audio ready' : 'Tap a key to wake audio'}
          </div>
        </div>

        <div className="pianoShell">
          <div className="pianoFrame">
            <div className="burstLayer" aria-hidden="true">
              {bursts.map((burst) => (
                <div
                  key={burst.id}
                  className="burstNote"
                  style={{
                    left: `${burst.x}%`,
                    top: `${burst.y}%`,
                    '--driftX': `${burst.driftX}px`,
                    '--driftY': `${burst.driftY}px`,
                    '--scale': burst.scale,
                  }}
                >
                  {burst.symbol}
                </div>
              ))}
            </div>
            <div className="piano">
              <div className="keys">
                {WHITE_KEYS.map((note, index) => (
                  <div
                    key={note}
                    className={`key white ${activeNotes.has(note) ? 'playing' : ''}`}
                    onPointerDown={(event) => {
                      event.preventDefault()
                      const rect = event.currentTarget.getBoundingClientRect()
                      const x = ((event.clientX - rect.left) / rect.width) * 100
                      const y = ((event.clientY - rect.top) / rect.height) * 100
                      activateNote(note, x, y)
                    }}
                    onPointerUp={() => deactivateNote(note)}
                    onPointerLeave={() => deactivateNote(note)}
                    onPointerCancel={() => deactivateNote(note)}
                    style={{ '--i': index }}
                  >
                    <div className="label">{note.replace(/\d/, '')}</div>
                  </div>
                ))}

                {WHITE_KEYS.map((note, index) => {
                  const black = BLACK_MAP[note]
                  if (!black) return null
                  const left = (index + 0.62) * (100 / WHITE_KEYS.length)
                  return (
                    <div
                      key={black}
                      className={`key black ${activeNotes.has(black) ? 'playing' : ''}`}
                      onPointerDown={(event) => {
                        event.preventDefault()
                        const rect = event.currentTarget.getBoundingClientRect()
                        const x = ((event.clientX - rect.left) / rect.width) * 100
                        const y = ((event.clientY - rect.top) / rect.height) * 100
                        activateNote(black, x, y)
                      }}
                      onPointerUp={() => deactivateNote(black)}
                      onPointerLeave={() => deactivateNote(black)}
                      onPointerCancel={() => deactivateNote(black)}
                      style={{ left: `${left}%` }}
                    >
                      <div className="label small">{black.replace(/\d/, '')}</div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="decor" aria-hidden="true">
        <div className="orb orbOne" />
        <div className="orb orbTwo" />
        <div className="spark sparkOne" />
        <div className="spark sparkTwo" />
      </div>
    </div>
  )
}

export default App
