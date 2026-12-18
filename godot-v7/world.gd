extends Node2D

const MAP_SIZE = Vector2(1920,1280)
const CELL = 12
const GRASS = preload("res://grass.png")
const STONE = preload("res://stone.png")
const WATER = preload("res://water.png")
const BRIDGE = preload("res://bridge.png")
const MALE = preload("res://male-sheet.png")
const FEMALE = preload("res://female-sheet.png")
const PROFILE_MENU = preload("res://profile_menu.gd")
const SAVE_PATH = "user://profile.json"
const ASSETS = {
	"house":preload("res://house.png"),
	"shop":preload("res://shop.png"),
	"pink_tree":preload("res://pink-tree.png"),
	"green_tree":preload("res://green-tree.png"),
	"flowers":preload("res://flowers.png"),
	"lantern":preload("res://lantern.png"),
	"fence":preload("res://fence.png"),
	"bush":preload("res://bush.png"),
	"bench":preload("res://bench.png"),
	"flower_patch":preload("res://flower-patch.png"),
	"rock":preload("res://rock.png"),
	"fountain":preload("res://fountain.png")
}
var profile: Dictionary = {}
var player = Vector2(800,650)
var target = player
var route: Array[Vector2] = []
var grid = AStarGrid2D.new()
var camera = Camera2D.new()
var objects: Array[Dictionary] = []
var obstacles: Array[Rect2] = []
var roads: Array[Rect2] = [
	Rect2(40,610,1010,92),Rect2(1190,610,690,92),
	Rect2(756,90,88,1110),Rect2(300,290,500,78),
	Rect2(300,330,78,320),Rect2(840,290,205,78),
	Rect2(1290,290,560,78),Rect2(1290,330,78,320),
	Rect2(820,925,230,78),Rect2(1190,925,660,78),
	Rect2(1715,660,78,302),Rect2(680,570,280,172)
]
var elapsed = 0.0
var walk_time = 0.0
var facing = 0
var flip = false
var rng = RandomNumberGenerator.new()
var profile_menu: Control
var name_label: Label

func river_x(y: float) -> float:
	return 1115.0 + 34.0*sin(y*0.006)

func _ready():
	texture_repeat = CanvasItem.TEXTURE_REPEAT_ENABLED
	rng.seed = 41355
	build_village()
	build_navigation()
	load_profile()
	if grid.is_point_solid(cell_at(player)):
		player = Vector2(800,650)
	add_child(camera)
	camera.position = player
	camera.position_smoothing_enabled = true
	camera.position_smoothing_speed = 8
	camera.limit_left = 0
	camera.limit_top = 0
	camera.limit_right = int(MAP_SIZE.x)
	camera.limit_bottom = int(MAP_SIZE.y)
	camera.make_current()
	camera.reset_smoothing()
	build_ui()

func cell_at(p: Vector2) -> Vector2i:
	return Vector2i(clampi(floori(p.x/CELL),0,159),clampi(floori(p.y/CELL),0,106))

func add_prop(kind: String, p: Vector2, height: float, block: Vector2):
	var texture: Texture2D = ASSETS[kind]
	objects.append({"kind":kind,"pos":p,"height":height,"texture":texture})
	if block != Vector2.ZERO:
		obstacles.append(Rect2(p-Vector2(block.x/2.0,block.y*0.8),block))

func is_road(p: Vector2, pad: float = 0) -> bool:
	for road in roads:
		if road.grow(pad).has_point(p): return true
	return abs(p.y-656)<46+pad and abs(p.x-river_x(p.y))<125

func clear_prop(p: Vector2, pad: float) -> bool:
	if is_road(p,pad) or abs(p.x-river_x(p.y))<105+pad: return false
	for obstacle in obstacles:
		if obstacle.grow(pad).has_point(p): return false
	return true

func build_village():
	for data in [
		["house",Vector2(470,278),152,Vector2(104,77)],
		["shop",Vector2(660,565),165,Vector2(108,70)],
		["house",Vector2(930,562),150,Vector2(98,72)],
		["house",Vector2(1450,270),158,Vector2(104,78)],
		["shop",Vector2(1655,578),164,Vector2(110,74)],
		["house",Vector2(1410,886),155,Vector2(103,72)],
		["house",Vector2(1750,1180),145,Vector2(99,72)],
		["shop",Vector2(500,960),154,Vector2(102,68)]
	]:
		add_prop(data[0],data[1],data[2],data[3])
	for p in [Vector2(275,590),Vector2(580,585),Vector2(870,585),Vector2(1005,590),Vector2(1230,590),Vector2(1510,590),Vector2(1810,590),Vector2(720,405),Vector2(870,190),Vector2(1400,900),Vector2(875,900)]:
		add_prop("lantern",p,55,Vector2(9,8))
	add_prop("fountain",Vector2(902,639),78,Vector2(59,42))
	for p in [Vector2(430,300),Vector2(494,300),Vector2(610,581),Vector2(970,580),Vector2(1410,292),Vector2(1480,292),Vector2(1625,596),Vector2(1690,596),Vector2(1377,898),Vector2(1445,898)]:
		add_prop("bush",p,29,Vector2(18,10))
	for p in [Vector2(573,583),Vector2(699,584),Vector2(958,584),Vector2(1320,565),Vector2(1560,575),Vector2(735,765),Vector2(965,765),Vector2(400,390),Vector2(530,390)]:
		add_prop("fence",p,23,Vector2(36,8))
	for p in [Vector2(707,730),Vector2(945,731),Vector2(630,385),Vector2(1550,393)]:
		add_prop("bench",p,36,Vector2(28,14))
	for y in range(25,1260,35):
		if y>590 and y<725: continue
		for side in [-1,1]:
			var p = Vector2(river_x(y)+side*97,y+rng.randf_range(-6,6))
			add_prop("rock",p,rng.randf_range(14,26),Vector2(17,12))
	for i in range(310):
		var p = Vector2(rng.randi_range(20,1900),rng.randi_range(35,1250))
		var edge = p.x<170 or p.x>1810 or p.y<155 or p.y>1140
		if not edge and rng.randf()>0.34: continue
		if not clear_prop(p,42): continue
		var kind = "pink_tree" if rng.randf()<0.45 else "green_tree"
		add_prop(kind,p,rng.randf_range(92,136),Vector2(30,26))
	for i in range(310):
		var p = Vector2(rng.randi_range(30,1890),rng.randi_range(30,1250))
		if clear_prop(p,12):
			add_prop("flower_patch" if rng.randf()<0.65 else "flowers",p,rng.randf_range(16,30),Vector2.ZERO)
	objects.sort_custom(func(a,b): return a.pos.y < b.pos.y)

func build_navigation():
	grid.region = Rect2i(0,0,160,107)
	grid.cell_size = Vector2(CELL,CELL)
	grid.offset = Vector2(CELL/2.0,CELL/2.0)
	grid.diagonal_mode = AStarGrid2D.DIAGONAL_MODE_ONLY_IF_NO_OBSTACLES
	grid.update()
	for y in range(107):
		for x in range(160):
			var p = Vector2(x*CELL+CELL/2.0,y*CELL+CELL/2.0)
			var solid = p.x<24 or p.x>1895 or p.y<24 or p.y>1250
			if abs(p.x-river_x(p.y))<85 and (p.y<620 or p.y>690):
				solid = true
			for obstacle in obstacles:
				if obstacle.grow(5).has_point(p):
					solid = true
					break
			grid.set_point_solid(Vector2i(x,y),solid)

func build_ui():
	var layer = CanvasLayer.new()
	add_child(layer)
	var panel = PanelContainer.new()
	layer.add_child(panel)
	panel.position = Vector2(12,12)
	panel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var style = StyleBoxFlat.new()
	style.bg_color = Color("#183c35d9")
	style.border_color = Color("#bfe3ad")
	style.set_border_width_all(1)
	style.set_corner_radius_all(7)
	style.content_margin_left = 10
	style.content_margin_right = 10
	style.content_margin_top = 6
	style.content_margin_bottom = 6
	panel.add_theme_stylebox_override("panel",style)
	var stack = VBoxContainer.new()
	stack.add_theme_constant_override("separation",1)
	panel.add_child(stack)
	var label = Label.new()
	label.text = "Sonnenruh"
	label.add_theme_font_size_override("font_size",19)
	label.add_theme_color_override("font_color",Color("#fff4d8"))
	stack.add_child(label)
	name_label = Label.new()
	name_label.add_theme_font_size_override("font_size",11)
	name_label.add_theme_color_override("font_color",Color("#c5e1b8"))
	stack.add_child(name_label)
	var edit = Button.new()
	layer.add_child(edit)
	edit.text = "Figur"
	edit.set_anchors_preset(Control.PRESET_TOP_RIGHT)
	edit.offset_left = -72
	edit.offset_right = -12
	edit.offset_top = 12
	edit.offset_bottom = 45
	edit.add_theme_font_size_override("font_size",13)
	edit.add_theme_stylebox_override("normal",style.duplicate())
	profile_menu = PROFILE_MENU.new()
	layer.add_child(profile_menu)
	profile_menu.accepted.connect(accept_profile)
	profile_menu.cancelled.connect(func(): profile_menu.hide())
	edit.pressed.connect(func():
		route.clear()
		profile_menu.open_profile(profile))
	if profile.is_empty():
		profile_menu.open_profile({})
	else:
		profile_menu.hide()
		update_profile_label()

func update_profile_label():
	name_label.text = str(profile.get("name","")) + " · Grafiktest"

func load_profile():
	if not FileAccess.file_exists(SAVE_PATH): return
	var saved = JSON.parse_string(FileAccess.get_file_as_string(SAVE_PATH))
	if not saved is Dictionary or str(saved.get("name","")).strip_edges().is_empty(): return
	profile = {"name":str(saved.name).left(20),"gender":"female" if saved.get("gender")=="female" else "male"}
	var pos = saved.get("position",[])
	if pos is Array and pos.size()==2:
		player = Vector2(clampf(float(pos[0]),26,1890),clampf(float(pos[1]),26,1245))

func save_profile():
	if profile.is_empty(): return
	var file = FileAccess.open(SAVE_PATH,FileAccess.WRITE)
	if file:
		file.store_string(JSON.stringify({"name":profile.name,"gender":profile.gender,"position":[player.x,player.y]}))

func accept_profile(selection: Dictionary):
	profile = selection
	profile_menu.hide()
	update_profile_label()
	save_profile()

func go(p: Vector2):
	var cell = cell_at(p)
	if grid.is_point_solid(cell):
		var found = false
		for radius in range(1,7):
			for y in range(-radius,radius+1):
				for x in range(-radius,radius+1):
					var c = cell+Vector2i(x,y)
					if grid.region.has_point(c) and not grid.is_point_solid(c):
						cell = c
						found = true
						break
				if found: break
			if found: break
		if not found: return
	route.assign(grid.get_point_path(cell_at(player),cell))
	if not route.is_empty():
		target = route[-1]

func _unhandled_input(event):
	if profile_menu.visible: return
	if event is InputEventScreenTouch and event.pressed:
		go(get_global_transform_with_canvas().affine_inverse()*event.position)
	elif event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
		go(get_global_mouse_position())

func _process(delta):
	elapsed += delta
	if not route.is_empty() and not profile_menu.visible:
		var direction = route[0]-player
		if direction.length()>1:
			if abs(direction.x)>abs(direction.y):
				facing = 1
				flip = direction.x<0
			else:
				facing = 2 if direction.y<0 else 0
				flip = false
			walk_time += delta
		player = player.move_toward(route[0],delta*120)
		if player.distance_to(route[0])<0.6:
			route.pop_front()
			if route.is_empty():
				save_profile()
	camera.position = player
	queue_redraw()

func draw_soft_ellipse(p: Vector2, size: Vector2, color: Color):
	draw_set_transform(p,0,size)
	draw_circle(Vector2.ZERO,1.0,color)
	draw_set_transform(Vector2.ZERO)

func river_band(width: float, color: Color):
	var points = PackedVector2Array()
	for y in range(0,1300,20):
		points.append(Vector2(river_x(y)-width,y))
	for y in range(1280,-20,-20):
		points.append(Vector2(river_x(y)+width,y))
	draw_colored_polygon(points,color)

func draw_river():
	river_band(98,Color("#4f7864"))
	river_band(91,Color("#af9e82"))
	river_band(83,Color("#348fa0"))
	var points = PackedVector2Array()
	var uvs = PackedVector2Array()
	for y in range(0,1300,20):
		points.append(Vector2(river_x(y)-77,y))
	for y in range(1280,-20,-20):
		points.append(Vector2(river_x(y)+77,y))
	for point in points:
		uvs.append(Vector2(point.x/WATER.get_width(),point.y/WATER.get_height()-elapsed*0.08))
	draw_polygon(points,PackedColorArray([Color.WHITE]),uvs,WATER)
	for i in range(68):
		var y = fmod(i*43.0+elapsed*25.0,1280.0)
		var x = river_x(y)+sin(i*4.3)*48.0
		draw_line(Vector2(x,y),Vector2(x+8+sin(i)*3,y+1),Color(0.74,0.98,1.0,0.25),1.2)

func draw_bridge():
	var width = 246.0
	var height = width*float(BRIDGE.get_height())/float(BRIDGE.get_width())
	var center = Vector2(river_x(656),656)
	draw_soft_ellipse(center+Vector2(0,12),Vector2(width/2.0,32),Color(0.02,0.11,0.17,0.25))
	draw_texture_rect(BRIDGE,Rect2(center-Vector2(width,height)/2.0,Vector2(width,height)),false)

func draw_object(object: Dictionary):
	var p: Vector2 = object.pos
	var height: float = object.height
	var tex: Texture2D = object.texture
	var width = height*float(tex.get_width())/float(tex.get_height())
	if object.kind not in ["flowers","flower_patch","rock","fence"]:
		draw_soft_ellipse(p+Vector2(3,1),Vector2(width*0.33,9),Color(0.08,0.21,0.16,0.24))
	draw_texture_rect(tex,Rect2(p-Vector2(width/2.0,height),Vector2(width,height)),false)

func draw_player():
	draw_soft_ellipse(player+Vector2(0,2),Vector2(11,5),Color(0.08,0.15,0.10,0.35))
	var sheet = FEMALE if profile.get("gender","male") == "female" else MALE
	var walking = not route.is_empty()
	var frame = [0,1,0,2][int(walk_time*8.0)%4] if walking else 0
	var source = Rect2(frame*64,facing*64,64,64)
	draw_set_transform(player,0,Vector2(-1 if flip else 1,1))
	draw_texture_rect_region(sheet,Rect2(-32,-61,64,64),source)
	draw_set_transform(Vector2.ZERO)

func road_shape(road: Rect2,radius: float) -> PackedVector2Array:
	var points = PackedVector2Array()
	var centers = [road.position+Vector2(radius,radius),Vector2(road.end.x-radius,road.position.y+radius),road.end-Vector2(radius,radius),Vector2(road.position.x+radius,road.end.y-radius)]
	for i in range(4):
		for step in range(5):
			var angle = PI + i*PI/2.0 + step*PI/8.0
			points.append(centers[i]+Vector2(cos(angle),sin(angle))*radius)
	return points

func draw_road_surface(road: Rect2):
	var shape = road_shape(road,18)
	var uvs = PackedVector2Array()
	for point in shape:
		uvs.append(Vector2(point.x/STONE.get_width(),point.y/STONE.get_height()))
	draw_polygon(shape,PackedColorArray([Color.WHITE]),uvs,STONE)

func draw_ambient():
	for i in range(10):
		var origin = Vector2(490+i*114,560+sin(i*2.15)*150)
		var p = origin+Vector2(sin(elapsed*1.1+i)*16,cos(elapsed*1.7+i)*11)
		var wing = 1.0+abs(sin(elapsed*20+i))*2.0
		draw_circle(p-Vector2(wing,0),1.4,Color("#ffe3a2"))
		draw_circle(p+Vector2(wing,0),1.4,Color("#ffacbe"))

func _draw():
	draw_texture_rect(GRASS,Rect2(Vector2.ZERO,MAP_SIZE),true)
	for road in roads:
		draw_colored_polygon(road_shape(road.grow(5),23),Color("#75a983"))
	for road in roads:
		draw_colored_polygon(road_shape(road.grow(2),20),Color("#cfb68d"))
	for road in roads:
		draw_road_surface(road)
	draw_river()
	draw_bridge()
	if not route.is_empty():
		draw_arc(target,8,0,TAU,24,Color("#fff2bd"),2)
	var drawn_player = false
	var view = Rect2(camera.get_screen_center_position()-get_viewport_rect().size/2.0-Vector2(180,180),get_viewport_rect().size+Vector2(360,360))
	for object in objects:
		if not drawn_player and object.pos.y>player.y:
			draw_player()
			drawn_player = true
		if view.has_point(object.pos): draw_object(object)
	if not drawn_player: draw_player()
	draw_ambient()
