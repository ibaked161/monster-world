extends Node2D

const MAP_SIZE = Vector2(960, 600)
var player = Vector2(460, 420)
var target = player
var route: Array[Vector2] = []
var trees: Array[Vector2] = []
var flowers: Array[Vector3] = []
var grass: Array[Vector3] = []
var houses = [Vector2(185, 125), Vector2(335, 100), Vector2(175, 300), Vector2(740, 125)]
var obstacles: Array[Rect2] = []
var grid = AStarGrid2D.new()
var camera = Camera2D.new()
var elapsed = 0.0
var rng = RandomNumberGenerator.new()
var font = ThemeDB.fallback_font

func _ready():
	rng.seed = 813
	for h in houses:
		obstacles.append(Rect2(h + Vector2(-48,-35),Vector2(96,76)))
	for i in range(110):
		var p = Vector2(rng.randi_range(20,940),rng.randi_range(20,580))
		if p.x > 610 and p.x < 690 or p.y > 355 and p.y < 455 or p.x > 390 and p.x < 520:
			continue
		if p.x > 100 and p.x < 390 and p.y < 365:
			continue
		trees.append(p)
		obstacles.append(Rect2(p-Vector2(12,10),Vector2(24,22)))
	for i in range(1800):
		grass.append(Vector3(rng.randi_range(0,960),rng.randi_range(0,600),rng.randi_range(0,3)))
	for i in range(260):
		flowers.append(Vector3(rng.randi_range(15,945),rng.randi_range(15,585),rng.randi_range(0,2)))
	grid.region = Rect2i(0,0,60,38)
	grid.cell_size = Vector2(16,16)
	grid.offset = Vector2(8,8)
	grid.diagonal_mode = AStarGrid2D.DIAGONAL_MODE_ONLY_IF_NO_OBSTACLES
	grid.update()
	for y in range(38):
		for x in range(60):
			var p = Vector2(x*16+8,y*16+8)
			var solid = river(p) and (p.y < 380 or p.y > 430)
			for obstacle in obstacles:
				if obstacle.grow(5).has_point(p):
					solid = true
			grid.set_point_solid(Vector2i(x,y),solid)
	add_child(camera)
	camera.position = player
	camera.position_smoothing_enabled = true
	camera.position_smoothing_speed = 7
	camera.limit_left = 0
	camera.limit_top = 0
	camera.limit_right = 960
	camera.limit_bottom = 600
	camera.make_current()

func river(p: Vector2) -> bool:
	return abs(p.x - (650 + sin(p.y * 0.012)*24)) < 36

func go(p: Vector2):
	var cell = Vector2i(clampi(int(p.x/16),0,59),clampi(int(p.y/16),0,37))
	if grid.is_point_solid(cell):
		var found = false
		for radius in range(1,5):
			for y in range(-radius,radius+1):
				for x in range(-radius,radius+1):
					var c = cell + Vector2i(x,y)
					if grid.region.has_point(c) and not grid.is_point_solid(c):
						cell = c
						found = true
						break
				if found: break
			if found: break
		if not found: return
	var start = Vector2i(player/16)
	route.assign(grid.get_point_path(start,cell))
	if route.size() > 0:
		target = route[-1]

func _unhandled_input(event):
	if event is InputEventScreenTouch and event.pressed:
		go(get_global_mouse_position() if not OS.has_feature("web") else get_global_transform_with_canvas().affine_inverse() * event.position)
	elif event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
		go(get_global_mouse_position())

func _process(delta):
	elapsed += delta
	if not route.is_empty():
		player = player.move_toward(route[0], delta*100)
		if player.distance_to(route[0]) < 0.5:
			route.pop_front()
	camera.position = player
	queue_redraw()

func rect(x,y,w,h,c):
	draw_rect(Rect2(x,y,w,h),Color(c))

func oval(p: Vector2,rx:float,ry:float,c):
	var points = PackedVector2Array()
	for i in range(24):
		var a = TAU*i/24
		points.append(p+Vector2(cos(a)*rx,sin(a)*ry))
	draw_colored_polygon(points,Color(c))

func path_at(p:Vector2):
	return abs(p.y-405)<24 or (abs(p.x-440)<23 and p.y < 420) or (p.x > 120 and p.x < 450 and abs(p.y-220)<20)

func _draw():
	rect(0,0,960,608,"#94c968")
	for g in grass:
		var p = Vector2(g.x,g.y)
		if not river(p) and not path_at(p):
			rect(p.x,p.y,5,2,["#88bf60","#a6d77a","#77b65c","#b2da80"][int(g.z)])
	for y in range(0,608,4):
		var x = 650 + sin(y*0.012)*24
		rect(x-42,y,84,5,"#d4cb86")
		rect(x-35,y,70,5,"#459cba")
		rect(x-29,y,58,5,"#60b9d1")
		if y%12==0:
			rect(x-24+fmod(y*3+elapsed*11,45),y,11,1,"#a1e2dc")
	for p in [Rect2(0,381,960,48),Rect2(417,0,46,405),Rect2(120,200,330,40)]:
		for y in range(int(p.position.y),int(p.end.y),8):
			for x in range(int(p.position.x),int(p.end.x),8):
				if not river(Vector2(x,y)):
					rect(x,y,8,8,["#d7ad72","#deb77b","#e5bd84"][posmod(x*7+y*13,3)])
	for f in flowers:
		var p = Vector2(f.x,f.y)
		if not river(p) and not path_at(p):
			rect(p.x,p.y,1,5,"#498e55")
			rect(p.x-2,p.y-2,5,3,["#f6df78","#f9a5ae","#fff5d5"][int(f.z)])
			rect(p.x,p.y-1,1,1,"#e99753")
	for y in range(380,431,5):
		rect(600,y,105,5,"#a97448")
		rect(602,y,101,2,"#e1ac68")
	for x in [600,700]:
		rect(x,377,5,58,"#79513c")
		rect(x+1,377,2,57,"#e2af6e")
	for h in houses:
		house(h)
	for t in trees:
		tree(t)
	# Fountain and flower beds in the village square.
	oval(Vector2(350,310),33,17,"#6e995a")
	oval(Vector2(350,305),29,15,"#869e92")
	oval(Vector2(350,303),25,11,"#c0d0bd")
	oval(Vector2(350,302),21,8,"#6fc5cd")
	rect(347,288,6,14,"#d1d6be")
	oval(Vector2(350,288),10,3,"#a8e8df")
	for i in range(10):
		var x=270+i*10
		rect(x,354,7,5,"#ae734e")
		rect(x+2,350,3,5,"#e8a4c8")
	if not route.is_empty():
		draw_arc(target,7,0,TAU,20,Color("#fff6c1"),2)
	# Explorer: layered shadow, boots, coat, satchel and cap.
	var bob = int(sin(elapsed*15)*2) if not route.is_empty() else 0
	var p = player+Vector2(0,bob)
	oval(player+Vector2(0,7),10,4,"#527c50")
	rect(p.x-5,p.y+2,4,6,"#694d49")
	rect(p.x+1,p.y+2,4,6,"#694d49")
	rect(p.x-6,p.y-7,12,11,"#387f91")
	rect(p.x-8,p.y-5,3,7,"#edbe91")
	rect(p.x+5,p.y-5,3,7,"#edbe91")
	rect(p.x-5,p.y-14,10,9,"#f3c7a0")
	rect(p.x-6,p.y-16,12,4,"#a95d43")
	rect(p.x-7,p.y-13,15,2,"#d08c53")
	rect(p.x-3,p.y-10,1,2,"#483e3b")
	rect(p.x+3,p.y-10,1,2,"#483e3b")
	rect(p.x+3,p.y-2,5,5,"#ca985b")
	var ui = camera.get_screen_center_position()-get_viewport_rect().size/2
	draw_rect(Rect2(ui+Vector2(10,10),Vector2(150,35)),Color("#fff3d4"))
	draw_rect(Rect2(ui+Vector2(10,10),Vector2(150,35)),Color("#a27c54"),false,2)
	draw_string(font,ui+Vector2(18,25),"SONNENRUH",HORIZONTAL_ALIGNMENT_LEFT,-1,14,Color("#565044"))
	draw_string(font,ui+Vector2(18,38),"Tippe zum Laufen",HORIZONTAL_ALIGNMENT_LEFT,-1,9,Color("#77654f"))

func house(p:Vector2):
	oval(p+Vector2(5,35),52,19,"#668d54")
	rect(p.x-43,p.y-6,86,42,"#a87955")
	rect(p.x-40,p.y-8,80,40,"#f4d8a2")
	for x in [-40,-20,20,37]:
		rect(p.x+x,p.y-8,3,40,"#85573f")
	rect(p.x-40,p.y+11,80,3,"#85573f")
	rect(p.x-45,p.y-34,90,28,"#914c49")
	for i in range(7):
		var inset = (6-i)*4
		rect(p.x-49+inset,p.y-45+i*5,98-inset*2,5,["#bd6650","#d17d58","#c67151"][i%3])
		for j in range(0,90-inset*2,12):
			rect(p.x-45+inset+j,p.y-41+i*5,1,3,"#a55748")
	rect(p.x-50,p.y-10,100,5,"#824b40")
	rect(p.x+17,p.y-47,10,22,"#a37c68")
	rect(p.x+15,p.y-48,14,4,"#715345")
	for x in [-29,21]:
		rect(p.x+x,p.y+3,13,14,"#98613f")
		rect(p.x+x+2,p.y+5,9,10,"#6ea7b0")
		rect(p.x+x+6,p.y+5,1,10,"#ead1a0")
		rect(p.x+x,p.y+18,13,4,"#8d5741")
		rect(p.x+x+2,p.y+16,3,3,"#ef9bab")
	rect(p.x-8,p.y+9,16,23,"#8c5c43")
	rect(p.x-6,p.y+12,12,20,"#b98652")
	rect(p.x+3,p.y+23,2,2,"#f1ce7b")
	rect(p.x-12,p.y+32,24,4,"#b7a58b")

func tree(p:Vector2):
	oval(p+Vector2(8,7),24,10,"#75a258")
	rect(p.x-4,p.y-13,8,22,"#866444")
	rect(p.x-2,p.y-11,3,18,"#b08c54")
	oval(p+Vector2(0,-18),23,21,"#397e4e")
	oval(p+Vector2(-8,-25),16,17,"#57a45a")
	oval(p+Vector2(9,-27),17,18,"#4d9552")
	oval(p+Vector2(-3,-34),15,13,"#79bd65")
	oval(p+Vector2(-9,-32),8,5,"#a3d479")
	oval(p+Vector2(12,-18),9,7,"#428c4e")
	for i in range(4):
		rect(p.x-13+i*7,p.y-22+(i%2)*6,3,2,"#86c16b")
