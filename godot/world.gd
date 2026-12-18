extends Node2D

const MAP_SIZE = Vector2(960, 640)
const CELL = 8
const ART = preload("res://sonnenruh-art.jpg")
const HERO = preload("res://hero-v2.png")
var player = Vector2(432, 430)
var target = player
var route: Array[Vector2] = []
var grid = AStarGrid2D.new()
var camera = Camera2D.new()
var elapsed = 0.0
var heading = 1.0
var paths: Array[PackedVector2Array] = [
	PackedVector2Array([Vector2(12,405),Vector2(100,421),Vector2(240,420),Vector2(410,410),Vector2(600,411),Vector2(730,410),Vector2(948,407),Vector2(948,452),Vector2(735,456),Vector2(600,453),Vector2(410,460),Vector2(240,456),Vector2(95,449),Vector2(12,450)]),
	PackedVector2Array([Vector2(411,6),Vector2(447,10),Vector2(427,55),Vector2(449,96),Vector2(461,125),Vector2(447,167),Vector2(444,220),Vector2(450,280),Vector2(463,340),Vector2(463,420),Vector2(420,420),Vector2(420,340),Vector2(410,285),Vector2(409,220),Vector2(415,165),Vector2(423,120),Vector2(410,90),Vector2(402,55)]),
	PackedVector2Array([Vector2(191,294),Vector2(221,264),Vector2(263,256),Vector2(351,258),Vector2(403,281),Vector2(413,322),Vector2(411,386),Vector2(378,398),Vector2(345,405),Vector2(345,445),Vector2(284,441),Vector2(284,399),Vector2(212,388),Vector2(189,356)]),
	PackedVector2Array([Vector2(130,234),Vector2(149,194),Vector2(160,177),Vector2(180,178),Vector2(179,205),Vector2(204,222),Vector2(223,243),Vector2(245,269),Vector2(224,286),Vector2(199,267),Vector2(173,249),Vector2(151,251)]),
	PackedVector2Array([Vector2(314,177),Vector2(340,178),Vector2(350,194),Vector2(347,218),Vector2(369,248),Vector2(385,273),Vector2(360,281),Vector2(320,232),Vector2(317,204)]),
	PackedVector2Array([Vector2(792,171),Vector2(823,165),Vector2(838,183),Vector2(823,199),Vector2(807,225),Vector2(780,230),Vector2(770,211)]),
	PackedVector2Array([Vector2(796,321),Vector2(823,320),Vector2(840,335),Vector2(830,365),Vector2(817,395),Vector2(817,420),Vector2(776,421),Vector2(786,380),Vector2(791,347)]),
	PackedVector2Array([Vector2(134,463),Vector2(239,467),Vector2(309,466),Vector2(375,465),Vector2(435,457),Vector2(463,474),Vector2(460,521),Vector2(421,555),Vector2(385,576),Vector2(347,554),Vector2(300,535),Vector2(257,524),Vector2(210,515),Vector2(163,505)]),
	PackedVector2Array([Vector2(470,145),Vector2(513,126),Vector2(558,145),Vector2(558,195),Vector2(516,243),Vector2(494,280),Vector2(505,322),Vector2(548,316),Vector2(580,341),Vector2(595,392),Vector2(565,410),Vector2(476,405),Vector2(464,315),Vector2(458,246)])
]
var fountain = Rect2(255,284,111,86)
var title_panel = PanelContainer.new()

func _ready():
	grid.region = Rect2i(0,0,120,80)
	grid.cell_size = Vector2(CELL,CELL)
	grid.offset = Vector2(CELL/2.0,CELL/2.0)
	grid.diagonal_mode = AStarGrid2D.DIAGONAL_MODE_ONLY_IF_NO_OBSTACLES
	grid.update()
	for y in range(80):
		for x in range(120):
			var p = Vector2(x*CELL+CELL/2.0,y*CELL+CELL/2.0)
			var walkable = false
			for polygon in paths:
				if Geometry2D.is_point_in_polygon(p,polygon):
					walkable = true
					break
			grid.set_point_solid(Vector2i(x,y),not walkable or fountain.has_point(p))
	add_child(camera)
	camera.position = player
	camera.position_smoothing_enabled = true
	camera.position_smoothing_speed = 8
	camera.zoom = Vector2(1.30,1.30)
	camera.limit_left = 0
	camera.limit_top = 0
	camera.limit_right = 960
	camera.limit_bottom = 640
	camera.make_current()
	var overlay = CanvasLayer.new()
	add_child(overlay)
	overlay.add_child(title_panel)
	title_panel.position = Vector2(12,12)
	title_panel.mouse_filter = Control.MOUSE_FILTER_IGNORE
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
	var title = Label.new()
	title.text = "Sonnenruh"
	title.add_theme_color_override("font_color",Color("#4a5b42"))
	title.add_theme_font_size_override("font_size",19)
	title.mouse_filter = Control.MOUSE_FILTER_IGNORE
	labels.add_child(title)
	var hint = Label.new()
	hint.text = "Tippe, um zu erkunden"
	hint.add_theme_color_override("font_color",Color("#786451"))
	hint.add_theme_font_size_override("font_size",10)
	hint.mouse_filter = Control.MOUSE_FILTER_IGNORE
	labels.add_child(hint)

func go(p: Vector2):
	var cell = Vector2i(clampi(int(p.x/CELL),0,119),clampi(int(p.y/CELL),0,79))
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
	var start = Vector2i(player/CELL)
	route.assign(grid.get_point_path(start,cell))
	if route.size() > 0:
		target = route[-1]

func _unhandled_input(event):
	if event is InputEventScreenTouch and event.pressed:
		go(get_global_transform_with_canvas().affine_inverse() * event.position)
	elif event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
		go(get_global_mouse_position())

func _process(delta):
	elapsed += delta
	if not route.is_empty():
		var direction = route[0]-player
		if abs(direction.x)>0.5:
			heading = sign(direction.x)
		player = player.move_toward(route[0], delta*95)
		if player.distance_to(route[0]) < 0.5:
			route.pop_front()
	camera.position = player
	queue_redraw()

func _draw():
	draw_texture_rect(ART,Rect2(Vector2.ZERO,MAP_SIZE),false)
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
	draw_texture_rect(HERO,Rect2(-12,-35,24,36),false)
	draw_set_transform(Vector2.ZERO)
