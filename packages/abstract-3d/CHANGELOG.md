# Change Log

All notable changes to this project will be documented in this file. The format is based on [Keep a Changelog](http://keepachangelog.com/) and this project adheres to [Semantic Versioning](http://semver.org/).

# [5.10.0] - 2026-12-17

- Added: the DXF renderer's layers take an `aciColor` and a `colorMode`, `"TrueColor"` by default, which writes both `color` and `aciColor`, or `"AciOnly"`, which writes only `aciColor`. Only writing ACI colors is useful for applications that has special logic based on the ACI index. For example AutoCAD treats ACI color 7 as adaptive, it changes based on background.

## [5.9.0] - 2026-12-16

- Added: the svg renderer draws a rotation view, e.g. an isometric, with the dimensions whose view faces it, in their planes as the three.js viewer draws them, e.g. the front's, top's and left's from the top left; `dimensionFacesRotation` tells whether a dimension's view faces a rotation. It drew a rotation view without dimensions

## [5.8.6] - 2026-12-11

- Fixed: the svg renderer's `gray_scale` grays a color to whole numbers, e.g. `rgb(50,50,50)` stays `rgb(50,50,50)`. It gave fractions, `rgb(50.05,50.05,50.05)`, which svg-to-pdfkit can't read, so in a PDF the lines, e.g. the dimensions', had no stroke and the fills were black

## [5.8.5] - 2026-12-11

- Added: the three.js viewer's option `dimensionFontSize`, the dimensions' text height in CSS pixels where the scene is fitted, e.g. the page's rem, for a scene of 3600 or larger, up to a step of 2^¼ larger, as `textHeightForSize` steps it with the scene's size. The scene is then fitted with its dimensions drawn at that height, so they stay inside the buffer zones, a little smaller where they take more room than its bounds leave. A new font size compiles, builds and fits the scene once
- Added: `textHeightForSize` takes the base text height, 32 by default; `textHeightForScreen` gives the text height that's a font size on screen at a fit's world units per pixel; `dimensionsBounds` gives the bounds of dimensions as they're drawn at a text height
- Added: `fitCamera`'s placement has `worldPerPixel`, the world units per CSS pixel at the scene's front, which the fit fills the usable area with

## [5.8.4] - 2026-12-09

- Fixed: the step renderer exports an `AbstractImage` image's drawing, e.g. a symbol, as wires, one product of all its lines, polylines, polygons, rectangles and ellipses, placed as the dxf renderer places them. It left out every image, as STEP has no bitmaps, which only a `Url` image is

## [5.8.3] - 2026-12-04

- Fixed: the svg renderer centers its texts on their position with `dominant-baseline`, which Firefox reads, instead of `alignment-baseline`, which it ignores, so they sat above it

## [5.8.2] - 2026-12-03

- Fixed: the three.js viewer draws a `stripes` material without specular, only its diffuse color, as it has no finish. It had a plain dielectric's highlights and the studio's reflections at a slant

## [5.8.0] - 2026-12-03

- Added: the material type `stripes`, orange by default, e.g. to mark the room kept free for maintenance: a box, cylinder, plane, shape or polygon of it is striped in its color, leaving out a plane's or shape's holes, `stripes.spacing` (60) apart at `stripes.angle` (45°) from right towards up as the front, right or top view sees each face in the scene, alike on opposite faces so their stripes line up in those views, and on every solid whichever way it's turned; other geometries are drawn plain, e.g. a sphere, which can't be unrolled. The dxf renderer draws the stripes as a HATCH on each flat face, a cylinder's ends, pie slices when it's partial, its cut sides and each facet of its curved side, as it's unrolled so the stripes meet round it, which CAD programs show and Autodesk's viewer only in its 2D views, a HATCH facing exactly along z turned a millionth, as eDrawings' 3D view leaves those out, and a striped cylinder's ends only their hatches within its sides' edges, without the faces filling them, whose seams to the center eDrawings shows; the three.js viewer draws them on the same faces and the curved side, opaque over the material's see-through color, evened out into a tint where they'd be under 5 pixels apart, without a finish, and outlines the geometry's edges in its color, a plane's or shape's holes too; the svg renderer draws a striped geometry by the dxf renderer's faces, each in the material's color under a pattern of its stripes laid in its plane as it's seen, outlined along the solid's own edges, not between a cylinder's curved side's facets or a polygon's triangles, so a partial cylinder as the part it is
- Fixed: the dxf renderer places a scene whose bounds aren't round the origin by them as turned by the view, their bottom left front corner at the origin, or their center with `Center`, and writes the file's extents where they're drawn. It put the scene twice as far from the origin along x and z, and the extents where the scene was in its own coordinates, so a viewer zooming to them, e.g. Autodesk's 3D view, could show nothing, as for a unit from aircalc
- Fixed: the dxf renderer colors an entity whose material's color is a hex code, e.g. `#f4f4ec` for a paint's RAL code, by it, as the other renderers do. It took only `rgb(r, g, b)` and drew any other color magenta
- Changed: the dxf renderer draws a cylinder's ends as one face each in CAD programs, its slices' edges to the center hidden, which showed as spokes

## [5.7.11] - 2026-12-02

- Changed: the three.js viewer's cursor over a group `canDragGroup` lets drag is grab instead of pointer

## [5.7.10] - 2026-12-02

- Changed: the three.js viewer picks a group whose `activeComponents` state is `Accept` anywhere on its green box, so a dragged group's middle snaps to the box's and drops on it while anywhere over it, also between the group's solids

## [5.7.9] - 2026-12-02

- Changed: the three.js viewer boxes a group whose `activeComponents` state is `Accept` as a selected group is, but in green, keeping its own colors, instead of filling its solids green; a dragged group's middle snaps to its box's while over it, as it does to an active relation's slab

## [5.7.8] - 2026-11-30

- Fixed: the three.js viewer's solids of opacity 0, e.g. pick boxes, write no depth, so the see-through solids and the selection's box behind them are drawn. Their depth hid them where they were behind one

## [5.7.7] - 2026-11-28

- Added: a group's `selection`, how the three.js viewer boxes the top-level group while it's selected: `box` one box round it, as before, or `solids` a box round each of its solids, e.g. along a cable's parts

## [5.7.6] - 2026-11-28

- Added: the viewer's `visibleTypes`, the types of the top-level groups shown as they are, e.g. `["Cable"]` to see the cables inside a unit; the other groups are faded and can't be clicked or hovered, as while relations are active
- Added: the group type `Cable`, an `IfcCableSegment` in IFC

## [5.7.5] - 2026-11-26

- Changed: the svg renderer draws texts and dimensions in gray scale too, with `gray_scale`, texts in the strokes' gray. A text kept its color and dimensions all their colors, e.g. an air stream's name in a black and white drawing

## [5.7.4] - 2026-11-26

- Changed: the svg renderer's gray scale strokes with `only_stroke` are darker, rgb(40, 40, 40) instead of rgb(85, 85, 85), so outline drawings read clearly when printed
- Fixed: the svg renderer strokes a shape with `only_stroke`, as it does a box, polygon or plane. It drew the shape's outline 0 wide, so with its fill the background it couldn't be seen, e.g. a plate heat exchanger's package

## [5.7.2] - 2026-11-24

- Fixed: the svg renderer draws a cylinder's or cone's curved ends turning the right way, which it drew bulging inward when they weren't seen side on
- Changed: the svg renderer draws a lathe whose profile goes one way along its axis, e.g. an air arrow, as it's seen, each section between its profile's points as a cylinder or cone is, instead of its facets
- Changed: the svg renderer draws a cylinder, cone or lathe partly hidden behind something drawn after it as it's seen, not by its facets

## [5.7.1] - 2026-11-24

- Fixed: the svg renderer orders by a symbol's, image's or other unsplittable element's plane rather than one through it, which put it on the side of its center, partly behind a face it's in front of
- Fixed: the svg renderer draws a hole in its face's plane, turned and foreshortened with it, where it is in 3D, its outline as thick as the face's; a plane's holes, which it left out; a cylinder end's in its plane
- Fixed: `bounds2FromVec2Array` of points all left of or below 0, whose max it gave as 0

## [5.7.0] - 2026-11-24

- Changed: the svg renderer draws a closed cylinder or cone as it's seen, its ends' ellipses joined by the lines touching both and the end toward the viewer, instead of its facets, where nothing else is drawn between its facets, else by its facets as before
- Changed: the svg renderer leaves out text seen from behind, as the viewer does, which it drew mirrored
- Changed: the svg renderer writes its numbers without trailing zeros, e.g. a `fill-opacity` of `1` instead of `1.0`

## [5.6.0] - 2026-11-24

- Added: a view can be a rotation, the scene's from the front as it's seen, both the viewer's `view` and `fitView`, upright without its roll, and the svg renderer's, without dimensions, e.g. `vec3(Math.atan(1 / Math.SQRT2), Math.PI / 4, 0)` isometric from the top left, or `-Math.PI / 4` from the top right
- Removed: the svg renderer's `TopLeft` and `TopRight` views, which are those rotations
- Changed: the svg renderer embeds an abstract image with its numbers to a tenth of a unit as it's drawn and without the `xmlns` of the svg it's in, and writes its matrices without trailing zeros
- Changed: the svg renderer draws the same svg a quarter to a half faster, creating fewer objects and ruling out most faces that can't hide one another by their bounds

## [5.5.0] - 2026-11-24

- Changed: the svg renderer draws faces in the order a BSP tree of their planes gives, instead of by mean depth, which drew parts through long faces in the isometric views, e.g. a unit's insides through its top. A face is split where another's plane cuts it, its pieces stroked only along its own edges, and drawn whole again where nothing drawn between them overlaps it; what an opaque face drawn later covers is left out. The tree's work is limited by the number of faces, past which what's left, the farthest, is drawn by mean depth, so a unit takes tens of milliseconds
- Changed: the svg renderer draws polygons as paths: those of one style drawn one after the other share its attributes in a group, and are one path when they're unstroked and opaque, or stroked and not filled; polygons neither filled nor stroked are left out
- Changed: style attributes on more than one element of an svg are given once, in its own `<style>`, by a class of `a3d-` and their hash, the same in every svg, so svgs on one page share it. The page overrides them with a selector of more than one class, e.g. `.a3d-root .a3d-stroke`
- Changed: the svg renderer draws a box's rounded corners as lines within half a unit of their quarter circle, a radius too small for that as a sharp corner
- Changed: the svg renderer leaves out what can't be seen: an image or a shape seen edge on, so the image isn't loaded, and an empty line of text
- Removed: `abstract-3d/svg-bsp`, as `abstract-3d/svg` orders its faces by a BSP tree

## [5.4.0] - 2026-11-24

- Added: the viewer's `onDropExternal`, a press outside the viewer released on it, with the relation or group under the pointer, or none, e.g. an item dragged from a menu to where it's inserted; the cursor grabbing while that press is held over it
- Added: the viewer's `onHoverRelation`, the active relation under the pointer and its shape's middle in client pixels, which a dragged group's middle snaps to, e.g. to snap what's dragged from outside the viewer the same way

## [5.3.4] - 2026-11-23

- Added: a material's `lit`, false to draw a solid in its flat color without the viewer's lights and shadows, e.g. a drawing's white faces

## [5.3.3] - 2026-11-23

- Changed: a dimension's text is drawn over its line as it reads, as ISO 129's method 1, on every side: under the measured points over the line towards them, no longer out from it; a neighbour's in the way still puts it under the line, alternating
- Changed: a vertical dimension's text reads bottom to top on both sides of the view; on the right it read top to bottom

## [5.3.2] - 2026-11-23

- Fixed: the viewer draws only the nearest surface of a see-through solid, e.g. glass or a material with an opacity, so it no longer shows its own insides, such as a lathe's inner rings; disabled groups still show what's in them

## [5.3.1] - 2026-11-23

- Changed: the viewer's `canDragGroup(id, rootData, data)` tells whether the top-level group pressed is dragged, e.g. one of a component's boxes drawn as a piece of its own, replacing `draggableIds`
- Changed: a drag moves the top-level group pressed, not the others of its id, e.g. one of a component's boxes; only it's drawn as it is while relations are active

## [5.3.0] - 2026-11-23

- Added: dragging groups in the viewer: a press on one of the `draggableIds` groups drags it rather than turning the camera; `onDragGroup` once the pointer moved past a click, e.g. to make the relations it can be dropped on active, and `onDropGroup` on its release, with the relation or group under the pointer, or none, also when Escape or the browser cancels it. A click on it still clicks. The dragged group follows the pointer, the point pressed under it on the plane facing the camera, its middle snapped onto an active relation's slab's while over it; it's drawn as it is while relations are active, not disabled. Dropped on a relation or group it stays there until the next scene, else it goes back
- Changed: the Accept material state is the hotspots' green, `#188a72`, rather than `rgb(0,148,91)`, and an accepting group's symbols are tinted toward it, also while selected, as a selected group's are toward the selection's blue; tinted symbols are darkened while hovered, as the others are

## [5.2.0] - 2026-11-22

- Added: a shape's `radius`, and `shape`'s, rounding the edges around its two faces, at most half its thickness, its outline kept; the viewer draws it so, the other renderers with sharp edges

## [5.1.0] - 2026-11-22

- Added: the svg renderer draws a box's `radius`, each face's corners at its `roundedEdges` seen end-on rounded as quarter circles, at most half the shorter side; a rounded box's faces seen edge-on are left out, the faces they're between drawing its rounded outline
- Added: `Lathe`, a profile turned about the y axis, e.g. an arrow, and `lathe` to make one: its points' x the radius, its ends off the axis closed, its `edgeRadius` rounding its corners and a tip on the axis. The viewer and IFC draw it as one rounded solid; SVG as one faceted solid with sharp edges; DXF, STEP and STL draw each side as a cylinder with sharp edges, and `latheCylinders` gives them
- Fixed: the viewer draws see-through solids before images, so a see-through solid behind an image, e.g. an arrow behind a symbol, is no longer drawn over it

## [5.0.0] - 2026-11-22

- Changed (breaking): a scene's `bounds`, the box the renderers fit their view to and draw the scene around, replaces its `center_deprecated` and `size_deprecated`: `bounds3FromPosAndSize(center, size)` gives it from them
- Changed (breaking): a scene's `dimensions_deprecated` is `dimensions`
- Removed (breaking): a scene's `rotation_deprecated`, the scene is drawn as its coordinates are; `dimensionConvertToTypeMesh` and `dimensionMeshifyAlignedDimension` no longer take a scene rotation, and `Utils.calculateVisibleViews` and `Utils.isViewVisible` are gone, a dimension being drawn in the view its `views` start with
- Added: `bounds3TransRot`, the box around a box turned and moved as `vec3TransRot` places a point, the same box when neither moved nor turned
- Changed: `vec3TransRot` returns the same point when neither moved nor turned, rather than a copy
- Changed (breaking): `sizeBoundsForCameraPos` takes the bounds to turn, about their center, rather than a size and a center
- Added: a scene's `boundsExternal`, the outer box of the external shell of the physical entity the scene is, without the ducts that carry the air to and from it or what's only drawn, e.g. its dimensions

## [4.3.8] - 2026-11-20

- Fixed: the viewer no longer logs "THREE.Object3D.add: object not an instance of THREE.Object3D" on each build without active relations

## [4.3.7] - 2026-11-19

- Added: STEP exports polygons, shapes, spheres, tubes and lines: a polygon as its quad or triangles and a shape as its outline extruded by its thickness, each 0.1 thick if flat; a sphere exactly, as is a tube along a circle or along a spline through points on an arc, e.g. a bend, and a tube along any other spline faceted; lines as wires. Text and images are left out
- Added: STEP cuts the holes in boxes, planes, shapes and untapered whole cylinders, round ones as circles
- Added: STEP exports an open cylinder as a wall 0.1 thick without ends, and a part of a cylinder closed by flat walls from its axis, as the viewer draws them
- Changed: STEP's planes are 0.1 thick, rather than 0.0001, so viewers tell their sides apart, e.g. eDrawings' selection color no longer z-fights with the other side's
- Fixed: STEP's boxes and planes are closed solids, their faces sharing their edges, rather than loose faces
- Fixed: STEP colors hex colors, e.g. `#F4F8F4`, rather than black
- Fixed: STEP makes a product of each mesh, as meshes of a kind shared one, which viewers, e.g. eDrawings, drew once for each of them
- Added: DXF exports shapes, spheres, tubes, lines and text: a shape as its outline cut into triangles, also if it's concave, on both sides of its thickness with walls between them, its holes left out; a sphere and a tube as faces, the tube along the same arcs and splines as in STEP; lines as LINEs; text as MTEXT in its own plane, left out if it faces away
- Fixed: DXF draws a polygon's points as a quad if there are 4, else as triangles, as the other renderers do, rather than as quads

## [4.3.6] - 2026-11-19

- Added: an image's `flip`, mirroring it across its own x and/or y axis, e.g. a symbol pointing the other way while still facing the viewer, which no rotation gives; a symbol's state badge stays upright on its top right corner

## [4.3.5] - 2026-11-18

- Changed: a disabled group's symbols are drawn over the relations' slabs and their outlines, under the insertion symbols, while relations are active

## [4.3.4] - 2026-11-18

- Changed: a disabled group's symbols, e.g. while relations are active, are drawn as they are, rather than a little see-through
- Changed: an active relation's slab's black outline is 0.08 text heights wide, half as wide

## [4.3.3] - 2026-11-18

- Added: an insertion symbol on each active relation's slab, a rounded square in the slab's green, edged in black, with a white plus, 3.4 text heights on every relation: facing the camera on the slab's edge that faces it most, leaning to the left of the screen and kept until another edge faces it clearly more, sliding onto the slab's near face and lying flat on it as the slab turns to face the camera; hidden whole by what's in front of its middle, never cut, darker while hovered, and it picks the relation
- Changed: an active relation's boxes are drawn as slabs with rounded corners across their thinnest side, in the products theme's primary green, `#188a72`, rather than its own color, at 70% opacity, solid while hovered, outlined in black 0.17 text heights wide
- Changed: a group's `bounds` are in the axes its position is in, its parent's, rather than its own, so an assembly's precomputed bounds, e.g. of the room each part takes, are passed as they are
- Changed: a selected group's symbols are tinted toward the selection's blue
- Changed: a disabled group's symbols, e.g. while relations are active, are a little see-through, at 60% opacity, less than its solids, those in an error or warning too
- Changed: an error's color is the products theme's, `#ab0e0e`, and a warning's, `rgb(247, 215, 101)`, in the fill of groups without symbols and in the frames and badges of symbols
- Changed: images, e.g. components' symbols, aren't written to depth, as flat markers, so they never cut the insertion symbols over them
- Fixed: the selection box's edges are smoothed by the canvas's multisampling, as the wide lines were jagged

## [4.3.1] - 2026-11-18

- Added: a group's `bounds`, its extent in its own axes, e.g. the room it takes in an assembly where its solids are smaller; the three.js viewer boxes a selected top-level group on them instead of its solids' bounds
- Fixed: the React `Viewer` compares `bufferZones` and `fitPadding` by value, as `camera`, so an inline object no longer refits the camera on every render, which snapped it back while turning it

## [4.3.0] - 2026-11-18

- Changed: the three.js viewer boxes selected groups on their solids' bounds, in their top-level group's axes, the box tinted, with bold edges, faint where hidden, instead of coloring them blue, so their colors stay their own
- Changed: an error or warning on a group with symbol images frames each symbol in the state's color with a badge on its corner, a red circle for an error, a yellow triangle for a warning, each with a white exclamation mark, instead of filling the group, which keeps its own colors and finishes; groups without symbols, e.g. profiles, are still filled, as is every accepted group
- Removed: `materialStateImages` and `ERROR_IMG_KEY`, as the viewer badges the symbols itself instead of replacing them by the error image
- Added: `fitPadding` per side, `{ left, right, top, bottom }`, each a fraction of the scene's half width or height on screen, the scene shifted away from the larger side, e.g. more room below it for dimensions there; a number pads every side alike, as before. Its type is exported as `FitPadding`

## [4.2.7] - 2026-11-17

- Fixed: the DXF renderer draws each dimension's line, end marks and extension lines at its measured points, where since 4.2.0 they were drawn where the dimension is in the scene, off by the scene's offset into the DXF and turned by its view; the DIMENSION entity's line position is the one drawn, moved out where `dimensionPlacements` moves it, so CAD programs that redraw dimensions from it draw them in the same place
- Fixed: the DXF's dimension style is scaled by the scene's text height, where it was always 44, so CAD programs that redraw dimensions draw their text at the height drawn; `renderScenes` scales it by the largest of its scenes' text heights, as a file has one dimension style

## [4.2.6] - 2026-11-17

- Added: the DXF renderer's `layers` option, `{ type: "ByGroupLayer", baseLayer, layers, dimLayer }`, which puts each group's meshes on the DXF layer named by its `layer`, or its nearest parent's, if `layers` lists it, else on layer `0`, styled by `baseLayer`; the listed layers are written to the layer table with their color, and the entities on them are drawn by layer (BYLAYER), so recoloring a layer in CAD recolors its entities. Dimensions are drawn on `dimLayer` if `layers` lists it, else on `0`. Set for all of `renderScenes`' scenes together, not per scene, as a file has one layer table
- Changed: without the `layers` option, every DXF entity is written on layer `0`, as readers already drew them, and the layer table has only `0`, without the unused `A3D` layer and application id

## [4.2.5] - 2026-11-15

- Changed: the three.js viewer draws a `galvanized` material with spangle, ragged zinc crystals about 10 scene units across, clustering into lighter and darker patches, each shaded, grainy and tilted a little of its own, faded out where they'd be only a few pixels wide; lighter than its color, as zinc reflects more than the matte gray it's usually given, and less shiny, at a roughness of 0.5

## [4.2.0] - 2026-11-10

- Added: `sceneTextHeight(groups)`, the text height of a scene, `textHeightForSize(size)` of its objects' size without its texts: 32 up to 3600 on the longest side, else as many steps of 2^¼ above it as the longest side needs, rounded up, so a text is at most 19% larger than in proportion to the scene's size. Every renderer draws its texts without a font size and its dimensions at it, their text, marks, gaps and lines sized by it
- Changed: a dimension's text, marks, gaps and lines are sized by the scene's text height, so they scale with the size of the unit, where its text was always 44: 32 up to 3600 on the longest side, larger above it
- Changed: `Text.fontSize` is optional, the scene's text height if not set; `boundsText` and `boundsGroup` take the text height for it, 44 if not given, and `boundsScene` the scene's
- Added: `Text.background`, a circle or a rectangle a depth behind the text, padded past it, with an outline, which every renderer draws at the text's size; `groupTextBackgrounds(group, textHeight)` turns them into the meshes drawn
- Added: `textSize(text, fontSize)`, how wide and high a text is drawn, as `boundsText` measures it
- Added: `dimensionPlacements(dimensions, textHeight)`, where each dimension's line and text are drawn, decided for the dimensions on the same line together, with the bounds of everything it draws to size the scene by; `dimensionMeshifyAlignedDimension` and `dimensionConvertToTypeMesh` take it with the text height, and every renderer passes them
- Changed: a dimension is drawn as its dimension line with a short mark across it at each end, as far to each side, an extension line from each measured point to it, broken half a gap short of each text it'd cross, an arrow inside each end pointing at it where both fit with a gap between them, and its text a gap from it, out from the dimension's middle; a text of several rows has its first row over the line, as the text reads, and the rest under it, each drawn as a text of its own, 1.2 text heights apart, so every renderer spaces them alike, with room left for it on both sides of the line
- Changed: a dimension's text, out from its middle, overhangs the dimension where it's wider and nothing's in the way, else it's drawn on the other side of the line, towards the measured points, alternating with its neighbours', even where every other one's still clash; placed together for the dimensions on a line, whichever is the clearest: texts out from the line and apart, and where it's even, the ones at the ends of the line out from it, with room past them
- Changed: a dimension line too near the measured points, or the line inside it on the same side, for the texts and marks between them is drawn further out, a gap past them; at the text height 44, lines 88 apart, as aircalc's, stay where they are

## [4.1.5] - 2026-11-10

- Changed: a gizmo click turns the camera itself, eased over 400 ms, together with the target, distance and orthographic zoom that `resetZoomAndPanOnClick` fits, instead of the gizmo's own animation followed by a jump to the fit; the controls stay still during the turn, so the camera no longer spins near the top and bottom views or snaps at the end
- Fixed: with `resetZoomAndPanOnClick`, a gizmo click fits the scene to the clicked side, edge or corner, where it fitted it to the viewer's `view`
- Fixed: dragging the gizmo turns the camera from the first pixel, where it waited 10 pixels and then jumped by all of them
- Fixed: a press on the gizmo released without a drag or a click on a side no longer leaves the camera controls disabled
- Fixed: hovering the gizmo highlights its sides at once, where the highlight waited for the next frame something else rendered
- Fixed: gizmo labels drawn before their web font loaded are redrawn in it once it has, by a new gizmo, where the redraw kept the old labels and detached the gizmo from the controls
- Fixed: disposing the viewer frees all of the gizmo's textures, materials and geometries and removes its element, where only every other one was freed

## [4.1.4] - 2026-11-04

- Changed: while relations are active, the groups faded as disabled are drawn unlit, so activating them the first time doesn't compile a lit shader for each finish, which took seconds

## [4.1.2] - 2026-11-03

- Changed: the svg renderer draws its elements by mean depth again, as before 4.0.0, as ordering a large scene's faces by a BSP tree or pairwise took seconds; nothing hidden is left out, and a closed cylinder's facets turned away and its end seen at an angle are drawn as before 4.0.0. The `"TopLeft"` and `"TopRight"` views are isometric again, not three-quarter

## [4.1.0] - 2026-11-02

- Added: `fitView(viewer, view)` in `abstract-3d/three` and `abstract-3d/react`, which turns the camera to a view and fits the scene inside the buffer zones, as a viewcube click with `resetZoomAndPanOnClick`; the view is kept for later fits, e.g. for a new canvas aspect
- Added: the React `Viewer`'s `onViewer` prop, called with the three.js viewer once it's created and with undefined when it's disposed, e.g. to `fitView` it or move its camera, which replaces 3.x's `canvasProps.onCreated`; its type is `ThreeViewer`

## [4.0.17] - 2026-11-01

- Fixed: the `react` and `react-dom` peer dependencies are `^19.0.0`, where the published package had pnpm's `catalog:` placeholder

## [4.0.13] - 2026-10-30

- Fixed: the three.js viewer no longer shakes the scene by a pixel after a change at a fractional pixel ratio, e.g. a Windows display at 125% or 150%: the gizmo left the viewport rounded, a pixel larger than the canvas, while frames that render shadows floored it, so frames alternated between the two sizes

## [4.0.11] - 2026-10-28

- Changed: a material's own `metalness` and `roughness` are drawn over its `type`'s finish instead of being ignored, so a type is a base finish to adjust
- Added: `materialTypeColors`, the usual color of each material type, for a material whose data gives only its type

## [4.0.10] - 2026-10-27

- Changed: sharper text: glyphs are rasterized at 96 px instead of 40, so large or zoomed-in text keeps smooth curves instead of lumpy edges, and their edges are antialiased over one screen pixel, so small text is darker and crisper
- Changed: with the studio, a soft bounce light from behind and below, so the back and underside of a unit aren't dark

## [4.0.6] - 2026-10-26

- Changed: the svg renderer's `"TopLeft"` and `"TopRight"` views are a three-quarter view, the front turned 30° and tilted 20°, so the front is foremost and less of the top is seen, instead of isometric
- Fixed: the svg renderer draws faces in the order a BSP tree of their planes gives, splitting a face where another's plane cuts it, instead of ordering whole faces pairwise, which drew some faces over nearer ones where faces cut through each other or covered each other in a cycle, e.g. a panel sunk into its frame, or a gap in a unit's top. A split face's pieces are stroked only along its own edges, and it's drawn whole again where nothing drawn between its pieces overlaps it; what an opaque face drawn later covers is still left out

## [4.0.5] - 2026-10-26

- Changed: darker, sharper shadows: the key light's shadows on the solids have a narrower penumbra and are darker, and the ground shadow is darker and less blurred

## [4.0.4] - 2026-10-26

- Changed: the studio is three.js's RoomEnvironment, a room with soft area lights whose walls and boxes glow a light gray, instead of the Studio Small 08 HDRI, so a flat metal face, e.g. a galvanized base frame, reads as silver from every angle instead of turning black where it mirrored the photo's dark walls; the studio is no longer a 680 KB chunk. `environmentIntensity` defaults to 0.45 with the studio, still 0.6 without it
- Changed: softer shadows: the key light's shadows on the solids have a wider penumbra and are lighter, the key light is weaker with more of the light from the studio, and the ground shadow is lighter and wider

## [4.0.3] - 2026-10-25

- Added: the svg renderer's `className` option, its svg's class besides `a3d-root`, e.g. sized to fill its box

## [4.0.2] - 2026-10-25

- Added: `classNames` in `abstract-3d/svg`, the classes the svg renderer puts on what it draws, so a page's CSS styles a drawing without reaching into it: `a3d-root` on its svg, e.g. sized to fill its box, `a3d-stroke` on each stroked element, e.g. as thick at any size, and `a3d-image` on an embedded picture or svg
- Changed: the material types' finishes are those of a product configurator's AHU: painted sheet smoother with a full, soft clearcoat, galvanized and aluminum fully metallic, stainless and copper smoother, plastic smoother

## [4.0.1] - 2026-10-24

- Changed: with `studio={false}`, the scene is lit brighter, closer to the studio, by a stronger sky and fill light, and metals keep more of their color, a light silver instead of mid gray

## [4.0.0] - 2026-10-24

- Changed (breaking): the react renderer is rewritten on plain three.js, without `@react-three/fiber`, `@react-three/drei`, `@react-three/postprocessing` and `suspend-react`. The new `abstract-3d/three` entry is the viewer without React (`createViewer`), and `abstract-3d/react` is a thin component around it. Solids of the same material are drawn as one batch, so a scene takes about a dozen draw calls whatever its size, and hover and selection repaint instance colors instead of re-rendering components

- Changed (breaking): `three`, `react` and `react-dom` are optional peer dependencies. `three` is needed by the `three`, `react` and `ifc` renderers; the `dxf`, `step`, `stl` and `svg` renderers don't use it

- Changed (breaking): the component is `Viewer` instead of `render`. Event callbacks get a `SceneEvent` (`nativeEvent` and the hit `point`) instead of r3f's `ThreeEvent`. `lights` is an array of three.js objects or a function of the scene that returns them, added to the environment's light, instead of a JSX element replacing the default lights

- Changed (breaking): `orbitContolsProps` is `controls`, the same OrbitControls options with the 3.x behavior: damping, the `onStart`, `onChange` and `onEnd` callbacks, and fitting the scene at first and for a new camera or canvas aspect. Pointer events pause while the camera is dragged

- Removed (breaking): ambient occlusion. The new `quality` prop sets the resolution instead: `"high"`, the default, renders at the screen's pixel ratio as 3.x did, `"medium"` at up to 1.5 and `"low"` at 1 pixel per CSS pixel, and `"auto"` starts at high and drops to low once moving gets slow

- Removed (breaking): `canvasProps` (use `className`, `style` and the new `onPointerMissed` prop, called for a click on nothing clickable), `createGroupKey`, `useAnimations` and `useOldMode`

- Changed: `controlsHelper` draws the viewcube or axes with `three-viewport-gizmo`, with the same options except `hideAxisHeads`, which is removed. Text is drawn with the system font (Helvetica or Arial), so no font is loaded

- Changed: the scene is lit by a photographed studio, Poly Haven's Studio Small 08 HDRI (CC0), which lights faces by which way they turn and gives metal and glass real reflections, instead of a strong ambient light that lit every face alike and directional lights. Its floor is light gray, as a product photo's white sweep, so metal facing forward or down isn't dark. It's bundled, about 200 kB gzipped, and loaded on demand by the 3D viewer only. `studio={false}` emulates it with three-point lighting instead, a weak sky and floor light, the key light, a fill and a rim light, without reflections, metals satin at most, which shows a first visit about 400 ms sooner, as compiling the reflection code into the shaders is most of a first start

- Added: `type` on `Material`, what the surface is: `"painted"`, `"galvanized"`, `"aluminum"`, `"stainless"`, `"copper"`, `"plastic"`, `"rubber"`, `"fabric"` or `"glass"` (`MaterialType`, `materialTypes`). The three.js viewer draws each with a physical finish of its own in the material's color, e.g. a clearcoat on painted sheet, a sheen on fabric, see-through glass, instead of `metalness` and `roughness`; a `type` that isn't one, e.g. a number from a database, is ignored. The README's Realistic scenes section shows which type to use for which part, and how to fill in `type`, `castShadow` and `radius`

- Added: `radius` on `Box`, which rounds its edges, e.g. by the bend of sheet metal, and `roundedEdges`, which of its 12 edges it rounds, all by default (`BoxEdge`, `boxEdges`), so a part made of several boxes, e.g. a corner piece, rounds only its outer edges. The three.js viewer shades the edges of boxes without holes as rounded by it, at least two pixels wide so far edges stay smooth, without extra geometry; the other renderers draw boxes sharp as before

- Added: shadows of the solids on themselves, e.g. under a roof or behind a profile, cast by a key light from the upper left front that lights the scene together with the studio (`environmentIntensity`, 0.6 by default). They're soft, letting some of the key light through, so faces under an overhang aren't black. Its shadow map is rendered once per scene, or each frame while something animates; transparent solids, e.g. glass, don't cast. Turn them off with `shadows={false}`, or for a material's solids with `castShadow: false` on it, e.g. for symbols and markers, which then cast neither these nor the ground shadow

- Added: a soft shadow on the ground under the scene, in a faint pool of light so it also shows on dark backgrounds, rendered once per scene so it costs nothing per frame. Turn it off with `groundShadow={false}`

- Added: the svg renderer's `view` can be `"TopLeft"` or `"TopRight"` (`SvgView`), an isometric view from the front's top left or top right, showing the front, the top and that side, e.g. as a sketch for a printout with `only_stroke` and an opaque `background`, whose fills then hide the lines behind them. Dimensions aren't drawn in it. Overlapping faces are drawn in the order they cover each other, instead of by their mean depth, which drew parts through long faces in views that aren't straight on

## [3.0.2] - 2026-10-17

- Added: `type` on `Group` and `Scene`, what it is (`GroupType`), e.g. `"AirHandler"`, `"Fan"`, `"WaterCoil"`, `"RotaryHeatExchanger"` or `"Part"` for a part of what it's in, `airType` on `Relation`, the air through it by where the unit's air comes in or goes out (`AirType`), `"fresh"`, `"supply"`, `"extract"` or `"exhaust"`, and `id` and `name` on `Scene`, what the scene is as a whole

- Added: the IFC renderer writes an element as the class of its `type` when the `entity` option doesn't give one, e.g. `IfcFan` or `IfcCoil` HYDRONICCOIL, and the ports of a relation with an `airType` as ducts of its system, VENTILATION for fresh and supply air and EXHAUST for extract and exhaust air, when the `port` option doesn't give their type. A scene with an `id`, `name` or `type` is one element with all its groups in it, e.g. an `IfcUnitaryEquipment` air handler

## [3.0.0] - 2026-10-14

- Removed (breaking): `hotSpots_deprecated` on `Scene` and the `HotSpot` type, and the react renderer's `activeHotSpots`, `onClickHotSpot`, `hotSpotTexts` and `showHotSpotTexts` props and the `HotSpotInfo` type. Use the scene's `relations` instead: the react renderer draws the `groups` of the relations whose ids are in the new `activeRelations` prop, clickable and darker when hovered, and calls the new `onClickRelation` prop with the clicked relation. While `activeRelations` is defined, even when empty, only the groups whose material state is Accept can be clicked, as with `activeHotSpots`

- Added: `id`, `name`, `description` and `layer` on `Group`. `id` identifies what the group is, sibling groups with the same `id` are parts of the same thing, `layer` is inherited by the groups below that don't have their own. `data` is now only the application's own and isn't read by any renderer

- Added: `relations` on `Scene`, connections between two groups by their `id` (`from` → `to`), or with one end where something outside the scene connects to a group, each with a position and rotation whose local x points along the flow, and optional `groups` as its shape, in the scene's coordinates like the top-level groups

- Added: the IFC renderer writes every relation as an `IfcDistributionPort` nested in each of its groups' elements, SOURCE in `from` and SINK in `to`, placed relative to the element, and connects the two ports of a relation with both ends with `IfcRelConnectsPorts`. The relation's groups are merged into the first port's shape. The new `port` option gives a relation's ports their type and system, e.g. `{ predefinedType: "DUCT", systemType: "VENTILATION" }`

- Added: `entity` option on the IFC renderer that gives each element its class, e.g. `{ entity: "IfcFan", predefinedType: "CENTRIFUGALAIRFOIL" }`, with the IFC4 PredefinedTypes of IfcUnitaryEquipment, IfcFan, IfcFilter, IfcCoil, IfcAirToAirHeatRecovery, IfcDamper, IfcDuctSilencer, IfcHumidifier and IfcBuildingElementProxy, which it defaults to, and IfcBuildingElementPart, e.g. for the parts of a casing that aren't equipment of their own

- Changed: the IFC GlobalId is derived from a hash of any `id` that isn't a uuid too, so every object with an id keeps its GlobalId between exports

- Changed (breaking): in the IFC renderer the groups that become elements are the top-level groups and the groups with an `id` or `name`, which also give the element's GlobalId, name and tag, instead of `data.id` and `data.name`. The layers come from `layer` on the groups, the `layer` option is removed. The `root` option is removed, wrap the groups in one group with a `name` and give it its class with `entity` instead

## [2.12.0] - 2026-10-12

- Changed (behaviour change): in the IFC renderer only groups whose `data` has an `id` or `name` become elements (top-level groups still always do). A group whose `data` only has other keys, e.g. `{ type: "panel" }`, is now metadata and its meshes are merged into the element above it, like a group without `data`

- Added: `layer` option on the IFC renderer that puts the shapes on presentation layers (CAD layers). It's called with the `data` of the groups from the root down to each group with `data`, and every mesh is on the layer of the nearest group above it that got one. Each layer is written as one `IfcPresentationLayerAssignment` on the mesh's `IfcTriangulatedFaceSet`, so one element can have shapes on several layers. Without `layer` the output is unchanged

- Added: the IFC renderer writes an `IfcOwnerHistory` (person, organization, application and creation date) on every object, and the author, organization and application in the file header. Set them with the new `author`, `organization` and `application` options, which default to an unknown author and organization and Abstract 3D by Divid AB

## [2.11.2] - 2026-10-05

- Added: `backfaceCulling` on `Material`, which makes the react renderer draw only the front side of meshes and images that use it, e.g. an image on the far wall that should not show through an open casing. Default is still both sides

## [2.11.0] - 2026-10-05

- Added: IFC renderer (`abstract-3d/ifc`, `Ifc.render(scene)`), exports an IFC4 file where every mesh is triangulated into an `IfcTriangulatedFaceSet` with its color, and every top-level group and every group with `data` becomes an `IfcBuildingElementProxy` aggregated into its parent element, groups without `data` are merged into their parent. The GlobalId comes from the group's `data.id` when it's a uuid. The `root` option wraps the whole scene in one element, e.g. an `IfcUnitaryEquipment` air handler

## [2.10.6] - 2026-10-05

- Fixed: the lines of a selected or hovered dimension are now also drawn in the select color in the react renderer

## [2.10.5] - 2026-10-01

- Changed: groups are memoized in the react renderer so unchanged groups skip re-rendering

## [2.10.4] - 2026-10-01

- Fixed: removed: zoom now resets when the 3D model changes in the react renderer. Reset only on gizmo click

## [2.10.3] - 2026-09-30

- Fixed: zoom now resets when the 3D model changes in the react renderer

## [2.10.2] - 2026-09-29

- Added optional `id` to `DimensionAligned` and `DimensionMesh` (and a last `id` argument to `alignedDimension`). In the react renderer a dimension with an id is clickable like a group when `onClickGroup` is given: it calls `onClickGroup`, `onHoverGroup` and `onContextMenuGroup` with that id, and is drawn in the select color when hovered or when its id is selected.

## [2.10.1] - 2026-09-29

- Bumped `three`, `@react-three/fiber`, `@react-three/drei` and `@react-three/postprocessing` dependencies. No functional changes.

## [2.10.0] - 2026-09-27

- Added optional `radiusEnd` to `Cylinder` (radius at the +y end, defaults to `radius`) for tapered cylinders and truncated cones, supported by all renderers. Holes are ignored on tapered cylinders.

## [2.9.0] - 2026-09-10

- Internal: activated `typescript/no-unnecessary-condition`. No functional changes.

## [2.8.0] - 2026-09-06

- Internal: activated 39 additional oxlint rules — curly, default-case, eqeqeq, init-declarations, no-alert, no-bitwise, no-case-declarations, no-empty-pattern, no-prototype-builtins, no-restricted-globals, no-restricted-properties, no-shadow, no-throw-literal, no-unused-vars, no-useless-return, node/global-require, one-var, prefer-const, prefer-object-spread, typescript/array-type, typescript/ban-tslint-comment, typescript/dot-notation, typescript/explicit-module-boundary-types, typescript/no-empty-object-type, typescript/no-explicit-any, typescript/no-require-imports, typescript/no-unnecessary-boolean-literal-compare, typescript/no-var-requires, typescript/no-wrapper-object-types, typescript/parameter-properties, typescript/prefer-nullish-coalescing, typescript/prefer-optional-chain, typescript/prefer-readonly, typescript/prefer-reduce-type-parameter, typescript/prefer-string-starts-ends-with, typescript/switch-exhaustiveness-check, typescript/unified-signatures, unicorn/no-array-sort — and upgraded `oxlint-config-divid` to 1.2.0. No functional changes.

## [2.7.31] - 2026-09-05

- Internal: adopt `verbatimModuleSyntax` and stricter compiler/lint settings (no unused locals/params, no bracket-free index-signature access, no non-null-assertion lint rule dropped). No functional changes.

## v2.7.4

- Added culled lines

## v2.7.0

- Added support for aligned dimensions for native dimension support in DXF

## v2.4.0

- Added support for tooltips.

## v2.2.0

- Added flag to react 3d renderer allowing user to force reset pan and zoom on cube/viewport click

## v2.1.0

- Made dxf exporter use LINE and POLYLINE instead of 3DFACE for the lines and polylines

## v2.0.9

- Made Text only front sided

## v1.7.0

- Allow using the abstract 3d scene origin in the DXF export

## v1.6.0

- Included abstract image and made a new Image component to draw abstract images.

## v1.4.0

- Added a flag to turn off alpha test on texture materials.

## v1.3.9

- Added a setting for the dxf exporter to specify the sides of the cylinders.

## v1.3.4

- Bugfix Polygon: THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.

## v1.3.1

- Text bounds calculation.

## v1.3.0

- Exposed functions to calculate bounds from geometry.

## v1.2.2

- Fixed the square holes to the SVG renderer
- Added opacity to the SVG elements

## v1.2.0

- Added holes rendering to the SVG renderer

## v1.1.4

- Added screen space ambient occlusion

## v1.1.0

- Added outlines to hotspots

## v0.9.0

- Added React event to React renderer callbacks

## v0.8.0

- Added reactPopovers to React renderer

## v0.7.0

- Added onHoverGroup to React renderer

## v0.1.0 - 2024-06-05

- Start of changelog.
