import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { STLExporter } from 'three/examples/jsm/exporters/STLExporter.js'
import { Box, Circle, Cylinder, Download, FolderOpen, Grid3X3, Maximize2, MousePointer2, RotateCcw, Save, Shapes, SlidersHorizontal, Trash2 } from 'lucide-react'

type Primitive = 'box' | 'cylinder' | 'sphere'
type Part = { id: string; name: string; type: Primitive; x: number; y: number; z: number; width: number; height: number; depth: number }
const starter: Part = { id: 'part-1', name: 'Part 1', type: 'box', x: 0, y: 0, z: 0, width: 40, height: 24, depth: 30 }

function makeGeometry(part: Part): THREE.BufferGeometry {
  if (part.type === 'cylinder') return new THREE.CylinderGeometry(part.width / 2, part.width / 2, part.height, 64)
  if (part.type === 'sphere') return new THREE.SphereGeometry(part.width / 2, 48, 32)
  return new THREE.BoxGeometry(part.width, part.height, part.depth)
}

function downloadText(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const anchor = document.createElement('a'); anchor.href = url; anchor.download = name; anchor.click()
  URL.revokeObjectURL(url)
}

export default function App() {
  const mountRef = useRef<HTMLDivElement>(null)
  const sceneRef = useRef<THREE.Scene | null>(null)
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null)
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null)
  const controlsRef = useRef<OrbitControls | null>(null)
  const meshRef = useRef<THREE.Mesh | null>(null)
  const [part, setPart] = useState<Part>(starter)
  const [units, setUnits] = useState<'mm' | 'in'>('mm')
  const [projectName, setProjectName] = useState('Untitled Part')
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    const host = mountRef.current
    if (!host) return
    const scene = new THREE.Scene(); scene.background = new THREE.Color('#171c23')
    sceneRef.current = scene
    const camera = new THREE.PerspectiveCamera(42, host.clientWidth / host.clientHeight, 0.1, 2000)
    camera.position.set(95, 85, 110); cameraRef.current = camera
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); renderer.setSize(host.clientWidth, host.clientHeight)
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap
    host.appendChild(renderer.domElement); rendererRef.current = renderer
    const controls = new OrbitControls(camera, renderer.domElement); controls.enableDamping = true; controls.dampingFactor = 0.07
    controlsRef.current = controls
    scene.add(new THREE.HemisphereLight('#dce8ff', '#343943', 2))
    const key = new THREE.DirectionalLight('#ffffff', 2.5); key.position.set(70, 110, 65); key.castShadow = true; scene.add(key)
    const grid = new THREE.GridHelper(240, 24, '#536174', '#303945'); scene.add(grid)
    const axes = new THREE.AxesHelper(38); scene.add(axes)
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), new THREE.ShadowMaterial({ opacity: 0.18 }))
    floor.rotation.x = -Math.PI / 2; floor.position.y = -0.08; floor.receiveShadow = true; scene.add(floor)
    const animate = () => { controls.update(); renderer.render(scene, camera) }
    renderer.setAnimationLoop(animate)
    const resize = () => { if (!host) return; camera.aspect = host.clientWidth / host.clientHeight; camera.updateProjectionMatrix(); renderer.setSize(host.clientWidth, host.clientHeight) }
    const observer = new ResizeObserver(resize); observer.observe(host)
    return () => { observer.disconnect(); renderer.setAnimationLoop(null); controls.dispose(); renderer.dispose(); host.removeChild(renderer.domElement) }
  }, [])

  useEffect(() => {
    const scene = sceneRef.current
    if (!scene) return
    if (meshRef.current) { scene.remove(meshRef.current); meshRef.current.geometry.dispose() }
    const geometry = makeGeometry(part)
    const material = new THREE.MeshStandardMaterial({ color: '#9bb8d8', metalness: 0.32, roughness: 0.34 })
    const mesh = new THREE.Mesh(geometry, material)
    mesh.position.set(part.x, part.y + (part.type === 'sphere' ? 0 : part.height / 2), part.z)
    mesh.castShadow = true; mesh.receiveShadow = true; scene.add(mesh); meshRef.current = mesh
    setSaved(false)
  }, [part])

  const dimensions = useMemo(() => units === 'mm' ? 1 : 1 / 25.4, [units])
  const update = (key: keyof Part, value: number | string) => setPart(p => ({ ...p, [key]: value }))
  const addPrimitive = (type: Primitive) => {
    setPart({ ...starter, id: crypto.randomUUID(), name: type === 'box' ? 'New Box' : type === 'cylinder' ? 'New Cylinder' : 'New Sphere', type })
  }
  const exportSTL = () => {
    if (!meshRef.current) return
    const exporter = new STLExporter()
    meshRef.current.updateMatrixWorld(true)
    const data = exporter.parse(meshRef.current, { binary: true })
    const url = URL.createObjectURL(new Blob([data], { type: 'model/stl' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = projectName.toLowerCase().replace(/\\s+/g, '-') + '.stl'
    anchor.click()
    URL.revokeObjectURL(url)
  }
  const saveProject = () => {
    localStorage.setItem('eizora-cad-project', JSON.stringify({ projectName, units, part }))
    setSaved(true)
  }
  const openProject = () => {
    const raw = localStorage.getItem('eizora-cad-project')
    if (!raw) return
    try { const data = JSON.parse(raw) as { projectName: string; units: 'mm' | 'in'; part: Part }; setProjectName(data.projectName); setUnits(data.units); setPart(data.part) } catch { /* Ignore invalid local project data. */ }
  }
  const resetView = () => { if (cameraRef.current && controlsRef.current) { cameraRef.current.position.set(95, 85, 110); controlsRef.current.target.set(0, 0, 0); controlsRef.current.update() } }

  return <main className="app-shell">
    <header className="topbar">
      <div className="brand"><div className="brand-mark"><Shapes size={19}/></div><div><strong>EIZORA <span>CAD</span></strong><small>STUDIO / 0.1</small></div></div>
      <div className="project-title"><input value={projectName} onChange={e => setProjectName(e.target.value)} aria-label="Project name"/><span className={saved ? 'saved' : ''}>{saved ? 'Saved locally' : 'Unsaved changes'}</span></div>
      <div className="top-actions"><button className="quiet" onClick={openProject}><FolderOpen size={15}/> Open</button><button className="quiet" onClick={saveProject}><Save size={15}/> Save</button><button className="primary" onClick={exportSTL}><Download size={15}/> Export STL</button></div>
    </header>
    <div className="workspace">
      <aside className="left-panel">
        <div className="panel-heading"><span>CREATE</span><span className="muted">01</span></div>
        <div className="tool-grid">
          <button className={part.type === 'box' ? 'tool active' : 'tool'} onClick={() => addPrimitive('box')}><Box/><span>Box</span></button>
          <button className={part.type === 'cylinder' ? 'tool active' : 'tool'} onClick={() => addPrimitive('cylinder')}><Cylinder/><span>Cylinder</span></button>
          <button className={part.type === 'sphere' ? 'tool active' : 'tool'} onClick={() => addPrimitive('sphere')}><Circle/><span>Sphere</span></button>
          <button className="tool disabled" title="Sketch tools are planned for the next milestone"><Grid3X3/><span>Sketch</span></button>
        </div>
        <div className="panel-divider"/>
        <div className="panel-heading"><span>MODEL TREE</span><span className="muted">1 OBJECT</span></div>
        <div className="tree-row selected"><Box size={15}/><span>{part.name}</span><span className="tree-dot"/></div>
        <div className="panel-note"><MousePointer2 size={14}/><span>Select a primitive to begin shaping your part.</span></div>
        <div className="panel-footer"><span className="status-dot"/> Geometry workspace ready</div>
      </aside>
      <section className="viewport-section">
        <div className="viewport-toolbar"><div className="mode-pill"><span/> SOLID</div><div className="view-actions"><button onClick={resetView} title="Reset view"><RotateCcw size={15}/></button><button onClick={resetView} title="Fit view"><Maximize2 size={15}/></button></div></div>
        <div className="viewport" ref={mountRef}/>
        <div className="viewport-hint">Orbit: drag · Pan: right-drag · Zoom: scroll</div>
        <div className="coordinate"><span>X</span> 0.00 <span>Y</span> 0.00 <span>Z</span> 0.00</div>
      </section>
      <aside className="right-panel">
        <div className="panel-heading"><span><SlidersHorizontal size={14}/> PARAMETERS</span><span className="muted">EDIT</span></div>
        <div className="unit-switch"><button className={units === 'mm' ? 'selected' : ''} onClick={() => setUnits('mm')}>mm</button><button className={units === 'in' ? 'selected' : ''} onClick={() => setUnits('in')}>in</button></div>
        <div className="field-group"><label>OBJECT NAME</label><input className="text-input" value={part.name} onChange={e => update('name', e.target.value)}/></div>
        <div className="field-group"><label>POSITION</label><div className="triple-fields">{(['x','y','z'] as const).map(axis => <label key={axis}><span>{axis.toUpperCase()}</span><input type="number" value={Number((part[axis] * dimensions).toFixed(2))} onChange={e => update(axis, Number(e.target.value) / dimensions)}/></label>)}</div></div>
        <div className="field-group"><label>SIZE <span className="label-note">{part.type === 'sphere' ? 'DIAMETER' : part.type === 'cylinder' ? 'DIAMETER / HEIGHT' : 'W × H × D'}</span></label>
          <div className="dimension-fields">
            <label><span>{part.type === 'sphere' ? 'Ø' : 'W'}</span><input type="number" min="0.1" step="0.1" value={Number((part.width * dimensions).toFixed(2))} onChange={e => update('width', Math.max(0.1, Number(e.target.value) / dimensions))}/></label>
            {part.type !== 'sphere' && <label><span>H</span><input type="number" min="0.1" step="0.1" value={Number((part.height * dimensions).toFixed(2))} onChange={e => update('height', Math.max(0.1, Number(e.target.value) / dimensions))}/></label>}
            {part.type === 'box' && <label><span>D</span><input type="number" min="0.1" step="0.1" value={Number((part.depth * dimensions).toFixed(2))} onChange={e => update('depth', Math.max(0.1, Number(e.target.value) / dimensions))}/></label>}
          </div>
        </div>
        <div className="spec-card"><div><span>VOLUME</span><strong>{(part.type === 'box' ? part.width * part.height * part.depth : part.type === 'sphere' ? (4/3)*Math.PI*(part.width/2)**3 : Math.PI*(part.width/2)**2*part.height).toFixed(1)} <small>mm³</small></strong></div><div><span>GEOMETRY</span><strong>{part.type.toUpperCase()}</strong></div></div>
        <button className="delete-button" onClick={() => setPart(starter)}><Trash2 size={14}/> Reset to starter part</button>
        <div className="right-footnote">Dimensions are stored in millimetres. Inch mode changes the displayed values.</div>
      </aside>
    </div>
    <footer className="statusbar"><span><i/> READY</span><span>LOCAL-FIRST WORKSPACE</span><span>UNITS: {units.toUpperCase()}</span><span>WEBGL VIEWPORT</span></footer>
  </main>
}