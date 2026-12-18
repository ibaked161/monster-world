extends Node2D

const MAP_SIZE = Vector2(960, 640)
const CELL = 8
const MALE = preload("res://knight.png")
const FEMALE = preload("res://champion.png")
const PROFILE_MENU = preload("res://profile_menu.gd")
const PROFILE_PATH = "user://monster-world-profile.json"
const CHUNKS = {
	Vector2i(-1,0): {"biome":"Sonnenruh","area":"Blütenwiesen","asset":"res://bluetenwiesen.jpg"},
	Vector2i(0,0): {"biome":"Sonnenruh","area":"Sonnenruh","asset":"res://sonnenruh-hd.jpg"},
	Vector2i(0,-1): {"biome":"Sonnenruh","area":"Mühlenrain","asset":"res://muehlenrain.jpg"},
	Vector2i(1,0): {"biome":"Flüsterwald","area":"Flüsterwald","asset":"res://fluesterwald-hd.jpg"},
	Vector2i(1,-1): {"biome":"Flüsterwald","area":"Mondlichtung","asset":"res://mondlichtung.jpg"},
	Vector2i(2,-1): {"biome":"Flüsterwald","area":"Nebelquellen","asset":"res://nebelquellen.jpg"},
	Vector2i(2,0): {"biome":"Bernsteinwald","area":"Bernsteinwald","asset":"res://bernsteinwald-hd.jpg"},
	Vector2i(3,0): {"biome":"Bernsteinwald","area":"Goldhain","asset":"res://goldhain.jpg"},
	Vector2i(3,-1): {"biome":"Bernsteinwald","area":"Kronenruinen","asset":"res://kronenruinen.jpg"}
}
const CHUNK_CELLS = Vector2i(120,80)
var map_panel: Control
var map_cells: GridContainer
var world_min = Vector2i.ZERO
var world_max = Vector2i.ZERO
var map_textures: Dictionary = {}
var profile: Dictionary = {}
var profile_menu: Control
var location_label: Label
var name_label: Label
var region_coord = Vector2i.ZERO
var player = Vector2(432, 430)
var target = player
var route: Array[Vector2] = []
var grid = AStarGrid2D.new()
var camera = Camera2D.new()
var elapsed = 0.0
var heading = 1.0
var paths: Array[PackedVector2Array] = [
	PackedVector2Array([Vector2(0,405),Vector2(100,421),Vector2(240,420),Vector2(410,410),Vector2(600,411),Vector2(730,410),Vector2(960,407),Vector2(960,452),Vector2(735,456),Vector2(600,453),Vector2(410,460),Vector2(240,456),Vector2(95,449),Vector2(0,450)]),
	PackedVector2Array([Vector2(411,0),Vector2(447,0),Vector2(427,55),Vector2(449,96),Vector2(461,125),Vector2(447,167),Vector2(444,220),Vector2(450,280),Vector2(463,340),Vector2(463,420),Vector2(420,420),Vector2(420,340),Vector2(410,285),Vector2(409,220),Vector2(415,165),Vector2(423,120),Vector2(410,90),Vector2(402,55)]),
	PackedVector2Array([Vector2(191,294),Vector2(221,264),Vector2(263,256),Vector2(351,258),Vector2(403,281),Vector2(413,322),Vector2(411,386),Vector2(378,398),Vector2(345,405),Vector2(345,445),Vector2(284,441),Vector2(284,399),Vector2(212,388),Vector2(189,356)]),
	PackedVector2Array([Vector2(130,234),Vector2(149,194),Vector2(160,177),Vector2(180,178),Vector2(179,205),Vector2(204,222),Vector2(223,243),Vector2(245,269),Vector2(224,286),Vector2(199,267),Vector2(173,249),Vector2(151,251)]),
	PackedVector2Array([Vector2(314,177),Vector2(340,178),Vector2(350,194),Vector2(347,218),Vector2(369,248),Vector2(385,273),Vector2(360,281),Vector2(320,232),Vector2(317,204)]),
	PackedVector2Array([Vector2(792,171),Vector2(823,165),Vector2(838,183),Vector2(823,199),Vector2(807,225),Vector2(780,230),Vector2(770,211)]),
	PackedVector2Array([Vector2(796,321),Vector2(823,320),Vector2(840,335),Vector2(830,365),Vector2(817,395),Vector2(817,420),Vector2(776,421),Vector2(786,380),Vector2(791,347)]),
	PackedVector2Array([Vector2(134,463),Vector2(239,467),Vector2(309,466),Vector2(375,465),Vector2(435,457),Vector2(463,474),Vector2(460,521),Vector2(421,555),Vector2(385,576),Vector2(347,554),Vector2(300,535),Vector2(257,524),Vector2(210,515),Vector2(163,505)]),
	PackedVector2Array([Vector2(470,145),Vector2(513,126),Vector2(558,145),Vector2(558,195),Vector2(516,243),Vector2(494,280),Vector2(505,322),Vector2(548,316),Vector2(580,341),Vector2(595,392),Vector2(565,410),Vector2(476,405),Vector2(464,315),Vector2(458,246)])
]
var forest_paths: Array[PackedVector2Array] = [
	PackedVector2Array([Vector2(0,421),Vector2(130,432),Vector2(225,420),Vector2(310,434),Vector2(430,420),Vector2(550,426),Vector2(670,420),Vector2(775,430),Vector2(865,425),Vector2(960,418),Vector2(960,466),Vector2(865,468),Vector2(775,455),Vector2(670,468),Vector2(550,466),Vector2(430,467),Vector2(310,470),Vector2(225,455),Vector2(130,464),Vector2(0,465)]),
	PackedVector2Array([Vector2(250,432),Vector2(248,397),Vector2(248,366),Vector2(245,340),Vector2(257,318),Vector2(279,293),Vector2(303,279),Vector2(294,263),Vector2(270,246),Vector2(273,226),Vector2(295,226),Vector2(323,259),Vector2(337,282),Vector2(315,303),Vector2(289,317),Vector2(271,342),Vector2(281,380),Vector2(296,431)]),
	PackedVector2Array([Vector2(278,237),Vector2(242,211),Vector2(249,183),Vector2(287,151),Vector2(335,121),Vector2(377,128),Vector2(418,150),Vector2(412,165),Vector2(378,185),Vector2(421,208),Vector2(402,234),Vector2(350,248),Vector2(301,247)]),
	PackedVector2Array([Vector2(687,427),Vector2(695,392),Vector2(708,369),Vector2(728,344),Vector2(745,317),Vector2(745,300),Vector2(728,282),Vector2(702,264),Vector2(695,245),Vector2(695,231),Vector2(716,206),Vector2(724,186),Vector2(754,186),Vector2(752,207),Vector2(735,231),Vector2(725,249),Vector2(740,268),Vector2(766,291),Vector2(777,316),Vector2(755,350),Vector2(729,378),Vector2(722,407),Vector2(722,434)]),
	PackedVector2Array([Vector2(710,176),Vector2(723,157),Vector2(772,156),Vector2(804,174),Vector2(799,190),Vector2(760,200),Vector2(724,195)])
]
var amber_paths: Array[PackedVector2Array] = [
	PackedVector2Array([Vector2(0,432),Vector2(200,434),Vector2(350,430),Vector2(470,436),Vector2(650,430),Vector2(800,434),Vector2(960,426),Vector2(960,471),Vector2(800,473),Vector2(650,470),Vector2(470,471),Vector2(350,471),Vector2(200,471),Vector2(0,469)]),
	PackedVector2Array([Vector2(270,436),Vector2(298,408),Vector2(313,383),Vector2(340,355),Vector2(373,338),Vector2(394,311),Vector2(425,276),Vector2(463,250),Vector2(510,236),Vector2(565,237),Vector2(617,248),Vector2(656,274),Vector2(641,310),Vector2(617,337),Vector2(632,365),Vector2(653,387),Vector2(648,422),Vector2(608,437)]),
	PackedVector2Array([Vector2(362,370),Vector2(329,370),Vector2(293,364),Vector2(267,343),Vector2(249,323),Vector2(234,323),Vector2(237,344),Vector2(254,365),Vector2(273,386),Vector2(308,402),Vector2(342,400)]),
	PackedVector2Array([Vector2(604,270),Vector2(645,238),Vector2(677,224),Vector2(704,204),Vector2(725,182),Vector2(737,163),Vector2(759,152),Vector2(789,147),Vector2(804,158),Vector2(791,174),Vector2(759,174),Vector2(743,195),Vector2(717,223),Vector2(691,242),Vector2(662,268),Vector2(640,291)])
]
var fountain = Rect2(255,284,111,86)
var title_panel = PanelContainer.new()

func chunk_at(p: Vector2) -> Vector2i:
	return Vector2i(floori(p.x/MAP_SIZE.x),floori(p.y/MAP_SIZE.y))

func cell_at(p: Vector2) -> Vector2i:
	return Vector2i(floori(p.x/CELL),floori(p.y/CELL))

func chunk_origin(coord: Vector2i) -> Vector2:
	return Vector2(coord)*MAP_SIZE

func path_rect(x: float, y: float, width: float, height: float) -> PackedVector2Array:
	return PackedVector2Array([Vector2(x,y),Vector2(x+width,y),Vector2(x+width,y+height),Vector2(x,y+height)])

func paths_for(coord: Vector2i) -> Array[PackedVector2Array]:
	if coord == Vector2i.ZERO: return paths
	if coord == Vector2i(1,0): return forest_paths
	if coord == Vector2i(2,0): return amber_paths
	var result: Array[PackedVector2Array] = [path_rect(0,430,960,23)]
	if coord == Vector2i(-1,0):
		result.append(PackedVector2Array([Vector2(405,442),Vector2(405,408),Vector2(386,365),Vector2(388,344),Vector2(410,329),Vector2(448,307),Vector2(469,280),Vector2(488,287),Vector2(465,325),Vector2(425,350),Vector2(412,368),Vector2(433,406),Vector2(433,442)]))
		result.append(PackedVector2Array([Vector2(430,305),Vector2(410,275),Vector2(428,240),Vector2(470,208),Vector2(510,170),Vector2(545,177),Vector2(554,213),Vector2(540,249),Vector2(507,282),Vector2(489,312)]))
	elif coord == Vector2i(0,-1):
		# The road ends at the western border of this region.
		result[0] = path_rect(130,430,830,23)
		result.append(path_rect(407,255,27,385))
		result.append(PackedVector2Array([Vector2(400,265),Vector2(389,226),Vector2(407,181),Vector2(435,164),Vector2(475,169),Vector2(504,202),Vector2(483,252),Vector2(448,280)]))
	elif coord == Vector2i(1,-1):
		result.append(PackedVector2Array([Vector2(398,442),Vector2(393,395),Vector2(393,350),Vector2(402,310),Vector2(427,278),Vector2(457,253),Vector2(472,264),Vector2(441,298),Vector2(425,333),Vector2(423,395),Vector2(427,442)]))
		result.append(PackedVector2Array([Vector2(424,274),Vector2(405,240),Vector2(429,194),Vector2(451,153),Vector2(483,129),Vector2(526,128),Vector2(557,155),Vector2(550,210),Vector2(517,244),Vector2(482,274)]))
	elif coord == Vector2i(2,-1):
		result.append(path_rect(405,330,31,116))
		result.append(PackedVector2Array([Vector2(409,344),Vector2(387,319),Vector2(352,291),Vector2(340,263),Vector2(365,225),Vector2(411,218),Vector2(445,228),Vector2(485,251),Vector2(500,278),Vector2(479,311),Vector2(443,339)]))
	elif coord == Vector2i(3,-1):
		result.append(path_rect(406,350,34,290))
		result.append(PackedVector2Array([Vector2(396,367),Vector2(376,330),Vector2(370,270),Vector2(395,217),Vector2(442,182),Vector2(497,183),Vector2(554,209),Vector2(570,261),Vector2(546,313),Vector2(502,348),Vector2(445,370)]))
		result.append(path_rect(450,130,54,60))
	elif coord == Vector2i(3,0):
		result.append(path_rect(410,0,22,445))
	return result

func navigation_for(coord: Vector2i):
	var first = coord-Vector2i.ONE
	grid.region = Rect2i(first*CHUNK_CELLS,CHUNK_CELLS*3)
	grid.cell_size = Vector2(CELL,CELL)
	grid.offset = Vector2(CELL/2.0,CELL/2.0)
	grid.diagonal_mode = AStarGrid2D.DIAGONAL_MODE_ONLY_IF_NO_OBSTACLES
	grid.update()
	for chunk_y in range(first.y,first.y+3):
		for chunk_x in range(first.x,first.x+3):
			var chunk = Vector2i(chunk_x,chunk_y)
			var origin = chunk*CHUNK_CELLS
			if not CHUNKS.has(chunk):
				grid.fill_solid_region(Rect2i(origin,CHUNK_CELLS))
				continue
			var area = paths_for(chunk)
			for y in range(CHUNK_CELLS.y):
				for x in range(CHUNK_CELLS.x):
					var p = Vector2(x*CELL+CELL/2.0,y*CELL+CELL/2.0)
					var walkable = false
					for polygon in area:
						if Geometry2D.is_point_in_polygon(p,polygon):
							walkable = true
							break
					grid.set_point_solid(origin+Vector2i(x,y),not walkable or (chunk == Vector2i.ZERO and fountain.has_point(p)))

func _ready():
	load_profile()
	region_coord = chunk_at(player)
	if not CHUNKS.has(region_coord):
		player = Vector2(432,430)
		region_coord = Vector2i.ZERO
	navigation_for(region_coord)
	if grid.is_point_solid(cell_at(player)):
		player = Vector2(432,430)
		region_coord = Vector2i.ZERO
		navigation_for(region_coord)
	for coord in CHUNKS:
		world_min = world_min.min(coord)
		world_max = world_max.max(coord)
	refresh_regions()
	add_child(camera)
	camera.position = player
	camera.position_smoothing_enabled = true
	camera.position_smoothing_speed = 8
	camera.zoom = Vector2(1.48,1.48)
	camera.limit_left = int(world_min.x*MAP_SIZE.x)
	camera.limit_top = int(world_min.y*MAP_SIZE.y)
	camera.limit_right = int((world_max.x+1)*MAP_SIZE.x)
	camera.limit_bottom = int((world_max.y+1)*MAP_SIZE.y)
	camera.make_current()
	var overlay = CanvasLayer.new()
	add_child(overlay)
	overlay.add_child(title_panel)
	title_panel.position = Vector2(12,12)
	title_panel.mouse_filter = Control.MOUSE_FILTER_PASS
	var style = StyleBoxFlat.new()
	style.bg_color = Color("#fff1d2e8")
	style.border_color = Color("#9b704d")
	style.set_border_width_all(1)
	style.set_corner_radius_all(8)
	style.content_margin_left = 12
	style.content_margin_right = 12
	style.content_margin_top = 7
	style.content_margin_bottom = 7
	title_panel.add_theme_stylebox_override("panel",style)
	var labels = VBoxContainer.new()
	labels.mouse_filter = Control.MOUSE_FILTER_IGNORE
	title_panel.add_child(labels)
	location_label = Label.new()
	var title = location_label
	title.text = CHUNKS[region_coord].area + " · V6"
	title.add_theme_color_override("font_color",Color("#4a5b42"))
	title.add_theme_font_size_override("font_size",19)
	title.mouse_filter = Control.MOUSE_FILTER_IGNORE
	labels.add_child(title)
	name_label = Label.new()
	var hint = name_label
	hint.text = "Tippe, um zu erkunden"
	hint.add_theme_color_override("font_color",Color("#786451"))
	hint.add_theme_font_size_override("font_size",10)
	hint.mouse_filter = Control.MOUSE_FILTER_IGNORE
	labels.add_child(hint)
	var edit_profile = Button.new()
	edit_profile.text = "Charakter"
	edit_profile.add_theme_font_size_override("font_size",11)
	edit_profile.custom_minimum_size = Vector2(0,24)
	edit_profile.add_theme_color_override("font_color",Color("#4a5b42"))
	edit_profile.add_theme_stylebox_override("normal",style.duplicate())
	var buttons = HBoxContainer.new()
	buttons.add_theme_constant_override("separation",5)
	labels.add_child(buttons)
	buttons.add_child(edit_profile)
	var map_button = Button.new()
	map_button.text = "Weltkarte"
	map_button.add_theme_font_size_override("font_size",11)
	map_button.custom_minimum_size = Vector2(0,24)
	map_button.add_theme_color_override("font_color",Color("#4a5b42"))
	map_button.add_theme_stylebox_override("normal",style.duplicate())
	buttons.add_child(map_button)
	create_world_map(overlay,style)
	map_button.pressed.connect(show_world_map)
	profile_menu = PROFILE_MENU.new()
	overlay.add_child(profile_menu)
	profile_menu.accepted.connect(accept_profile)
	profile_menu.cancelled.connect(func(): profile_menu.hide())
	edit_profile.pressed.connect(func():
		route.clear()
		profile_menu.open_profile(profile))
	if profile.is_empty():
		profile_menu.open_profile({})
	else:
		profile_menu.hide()
		update_profile_label()

func create_world_map(overlay: CanvasLayer, style: StyleBoxFlat):
	map_panel = Control.new()
	overlay.add_child(map_panel)
	map_panel.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	map_panel.mouse_filter = Control.MOUSE_FILTER_STOP
	var backdrop = ColorRect.new()
	backdrop.color = Color("#183e36bb")
	backdrop.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	map_panel.add_child(backdrop)
	var center = CenterContainer.new()
	center.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	map_panel.add_child(center)
	var panel = PanelContainer.new()
	panel.add_theme_stylebox_override("panel",style.duplicate())
	center.add_child(panel)
	var content = VBoxContainer.new()
	content.add_theme_constant_override("separation",8)
	panel.add_child(content)
	var title = Label.new()
	title.text = "Weltkarte · 9 Gebiete"
	title.add_theme_color_override("font_color",Color("#405744"))
	title.add_theme_font_size_override("font_size",20)
	content.add_child(title)
	map_cells = GridContainer.new()
	map_cells.columns = world_max.x-world_min.x+1
	map_cells.add_theme_constant_override("h_separation",3)
	map_cells.add_theme_constant_override("v_separation",3)
	content.add_child(map_cells)
	var close = Button.new()
	close.text = "Schließen"
	close.pressed.connect(func(): map_panel.hide())
	content.add_child(close)
	map_panel.hide()

func show_world_map():
	route.clear()
	for child in map_cells.get_children():
		map_cells.remove_child(child)
		child.queue_free()
	for y in range(world_min.y,world_max.y+1):
		for x in range(world_min.x,world_max.x+1):
			var coord = Vector2i(x,y)
			var tile = PanelContainer.new()
			tile.custom_minimum_size = Vector2(51,64)
			var box = StyleBoxFlat.new()
			box.set_corner_radius_all(4)
			box.bg_color = Color("#ddd1b9")
			if CHUNKS.has(coord):
				var biome = CHUNKS[coord].biome
				box.bg_color = Color("#e6bc9d") if biome == "Bernsteinwald" else Color("#85b8a1") if biome == "Flüsterwald" else Color("#b8d5a5")
			if coord == region_coord:
				box.bg_color = Color("#f4ca7c")
				box.border_color = Color("#9b704d")
				box.set_border_width_all(2)
			tile.add_theme_stylebox_override("panel",box)
			map_cells.add_child(tile)
			if not CHUNKS.has(coord): continue
			var label = Label.new()
			label.text = CHUNKS[coord].area
			label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
			label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
			label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
			label.add_theme_font_size_override("font_size",9)
			label.add_theme_color_override("font_color",Color("#304739"))
			tile.add_child(label)
	map_panel.show()

func update_profile_label():
	name_label.text = str(profile.get("name","")) + "  ·  Tippe zum Laufen"

func load_profile():
	if not FileAccess.file_exists(PROFILE_PATH): return
	var saved = JSON.parse_string(FileAccess.get_file_as_string(PROFILE_PATH))
	if not saved is Dictionary or str(saved.get("name","")).strip_edges().is_empty(): return
	var gender = str(saved.get("gender","male"))
	profile = {"name":str(saved.name).left(20),"gender":"female" if gender == "female" else "male"}
	var position = saved.get("position",[])
	if position is Array and position.size() == 2:
		if (position[0] is float or position[0] is int) and (position[1] is float or position[1] is int):
			player = Vector2(float(position[0]),float(position[1]))

func save_profile():
	if profile.is_empty(): return
	var file = FileAccess.open(PROFILE_PATH,FileAccess.WRITE)
	if file:
		file.store_string(JSON.stringify({"name":profile.name,"gender":profile.gender,"position":[player.x,player.y]}))

func accept_profile(selection: Dictionary):
	profile = selection
	update_profile_label()
	profile_menu.hide()
	save_profile()

func refresh_regions():
	var nearby = Rect2(player-Vector2(360,360),Vector2(720,720))
	for coord in CHUNKS:
		var bounds = Rect2(chunk_origin(coord),MAP_SIZE)
		if nearby.intersects(bounds):
			if not map_textures.has(coord):
				map_textures[coord] = ResourceLoader.load(CHUNKS[coord].asset,"Texture2D",ResourceLoader.CACHE_MODE_IGNORE)
		elif map_textures.has(coord):
			map_textures.erase(coord)

func go(p: Vector2):
	var cell = cell_at(p)
	if not grid.region.has_point(cell): return
	if grid.is_point_solid(cell):
		var closest = cell
		var distance = INF
		for radius in range(1,9):
			for y in range(-radius,radius+1):
				for x in range(-radius,radius+1):
					var c = cell + Vector2i(x,y)
					if not grid.region.has_point(c) or grid.is_point_solid(c):
						continue
					var d = Vector2(c).distance_squared_to(Vector2(cell))
					if d < distance:
						distance = d
						closest = c
			if distance < INF: break
		if distance == INF: return
		cell = closest
	var start = cell_at(player)
	route.assign(grid.get_point_path(start,cell))
	if route.size() > 0:
		target = route[-1]

func _unhandled_input(event):
	if profile_menu.visible or map_panel.visible: return
	if event is InputEventScreenTouch and event.pressed:
		go(get_global_transform_with_canvas().affine_inverse() * event.position)
	elif event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
		go(get_global_mouse_position())

func _process(delta):
	elapsed += delta
	if not route.is_empty() and not profile_menu.visible and not map_panel.visible:
		var direction = route[0]-player
		if abs(direction.x)>0.5:
			heading = sign(direction.x)
		player = player.move_toward(route[0], delta*90)
		if player.distance_to(route[0]) < 0.5:
			route.pop_front()
			if route.is_empty(): save_profile()
	var current = chunk_at(player)
	if current != region_coord:
		region_coord = current
		navigation_for(current)
		location_label.text = CHUNKS[current].area + " · V6"
	refresh_regions()
	camera.position = player
	queue_redraw()

func _draw():
	for coord in map_textures:
		draw_texture_rect(map_textures[coord],Rect2(chunk_origin(coord),MAP_SIZE),false)
	# Small, softly animated ripples in the open water.
	for i in range(13):
		var y = 24.0 + fmod(i*43.0 + elapsed*12.0,590.0)
		if y > 400 and y < 470: continue
		var x = 672.0 + sin(y*0.017)*24.0
		draw_line(Vector2(x,y),Vector2(x+3.0+sin(elapsed*3+i)*2,y),Color(0.85,1.0,1.0,0.30),1.2)
	for i in range(8):
		var origin = Vector2(160+i*95,390+sin(i*1.7)*50)
		var butterfly = origin+Vector2(sin(elapsed*1.1+i)*12,cos(elapsed*1.5+i)*8)
		var wings = 1.0+abs(sin(elapsed*16+i))*2.0
		draw_circle(butterfly-Vector2(wings,0),1.2,Color("#ffe09c"))
		draw_circle(butterfly+Vector2(wings,0),1.2,Color("#fff3c9"))
	if not route.is_empty():
		draw_arc(target,5.5,0,TAU,24,Color(1,0.97,0.72,0.85),1.4)
	draw_set_transform(player+Vector2(0,1),0,Vector2(1,0.36))
	draw_circle(Vector2.ZERO,9,Color(0.14,0.18,0.12,0.40))
	draw_set_transform(Vector2.ZERO)
	var bob = abs(sin(elapsed*12))*1.6 if not route.is_empty() else 0.0
	draw_set_transform(player-Vector2(0,bob),0,Vector2(heading,1))
	var hero = FEMALE if profile.get("gender","male") == "female" else MALE
	draw_texture_rect(hero,Rect2(-16,-39,30,40),false)
	draw_set_transform(Vector2.ZERO)
