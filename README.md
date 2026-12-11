# Eizora CAD Studio

**Precision 2D drafting + 3D product and mechanical design.**

Eizora CAD Studio is a local-first browser CAD workspace. The product direction combines mechanical CAD and product-design workflows on one shared geometry core.

## Current prototype (0.1)

- Interactive Three.js 3D viewport with orbit, pan, zoom, grid and axes.
- Create and switch between box, cylinder and sphere primitives.
- Edit object dimensions and position numerically.
- Switch displayed dimensions between millimetres and inches.
- Calculate primitive volume.
- Save and reopen the current project in browser local storage.
- Export the selected primitive as STL.

This is an early geometry-workspace foundation, not yet a full parametric CAD system.

## MVP workflow

1. Create a 2D sketch on a work plane.
2. Draw lines, rectangles and circles with snapping and exact dimensions.
3. Extrude a closed profile into a solid.
4. Create a secondary sketch on a face.
5. Cut a hole or pocket.
6. Export the resulting solid to STL and OBJ.

## Planned milestones

- **M0 — Workspace foundation:** viewport, primitive geometry, numeric editing, local save and STL export.
- **M1 — Sketcher:** work planes, line/rectangle/circle tools, snapping, dimensions and profile validation.
- **M2 — Feature modelling:** extrude, revolve, cut and feature history.
- **M3 — Manufacturing handoff:** robust STL/OBJ export, units, mesh validation and project portability.
- **Later:** assemblies, technical drawings, STEP import/export and richer constraints.

## Technical direction

- React + TypeScript + Vite
- Three.js for viewport and mesh presentation
- Geometry-kernel evaluation before committing to advanced solid modelling
- Local-first project storage; no paid APIs or cloud dependency

## Development

```bash
npm install
npm run dev
npm run build
```

## Product rule

Every visible tool must perform its advertised operation. Features that are not implemented remain clearly marked as planned—not presented as working CAD functionality.
