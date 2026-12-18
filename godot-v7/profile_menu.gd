extends Control

signal accepted(profile: Dictionary)
signal cancelled

const MALE = preload("res://male-portrait.png")
const FEMALE = preload("res://female-portrait.png")
var name_field: LineEdit
var start_button: Button
var continue_button: Button
var male_button: Button
var female_button: Button
var selected_gender = "male"

func _ready():
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_STOP
	var backdrop = ColorRect.new()
	backdrop.color = Color("#183e36bb")
	backdrop.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(backdrop)
	var center = CenterContainer.new()
	center.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(center)
	var panel = PanelContainer.new()
	panel.custom_minimum_size = Vector2(296,0)
	panel.add_theme_stylebox_override("panel", box(Color("#fff2d6"),Color("#806748"),14,14))
	center.add_child(panel)
	var form = VBoxContainer.new()
	form.add_theme_constant_override("separation",10)
	panel.add_child(form)
	var title = label("Monster World",25,Color("#315743"))
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	form.add_child(title)
	var subtitle = label("Erstelle deinen Charakter",15,Color("#6b6453"))
	subtitle.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	form.add_child(subtitle)
	var row = HBoxContainer.new()
	row.alignment = BoxContainer.ALIGNMENT_CENTER
	row.add_theme_constant_override("separation",10)
	var group = ButtonGroup.new()
	male_button = character_card("Mann",MALE,group)
	female_button = character_card("Frau",FEMALE,group)
	row.add_child(male_button)
	row.add_child(female_button)
	male_button.button_pressed = true
	male_button.pressed.connect(func(): selected_gender = "male")
	female_button.pressed.connect(func(): selected_gender = "female")
	form.add_child(label("Dein Name",13,Color("#5c5343")))
	name_field = LineEdit.new()
	name_field.placeholder_text = "Name eingeben"
	name_field.max_length = 20
	name_field.custom_minimum_size = Vector2(0,39)
	name_field.add_theme_font_size_override("font_size",16)
	name_field.add_theme_color_override("font_color",Color("#283d34"))
	name_field.add_theme_color_override("font_placeholder_color",Color("#8b8374"))
	name_field.add_theme_stylebox_override("normal",box(Color("#fffaf0"),Color("#aa9274"),7,8))
	name_field.add_theme_stylebox_override("focus",box(Color("#fffaf0"),Color("#46846a"),7,8))
	form.add_child(name_field)
	form.add_child(row)
	start_button = Button.new()
	start_button.text = "Abenteuer starten"
	start_button.custom_minimum_size = Vector2(0,43)
	start_button.add_theme_font_size_override("font_size",16)
	start_button.add_theme_stylebox_override("normal",box(Color("#367a58"),Color("#285a43"),8,8))
	start_button.add_theme_stylebox_override("hover",box(Color("#478e67"),Color("#285a43"),8,8))
	start_button.add_theme_stylebox_override("pressed",box(Color("#285a43"),Color("#285a43"),8,8))
	start_button.add_theme_stylebox_override("disabled",box(Color("#b1b5a0"),Color("#8c927d"),8,8))
	form.add_child(start_button)
	start_button.pressed.connect(submit)
	name_field.text_changed.connect(func(value): start_button.disabled = value.strip_edges().is_empty())
	name_field.text_submitted.connect(func(_value): submit())
	continue_button = Button.new()
	continue_button.text = "Zurück zum Spiel"
	continue_button.custom_minimum_size = Vector2(0,32)
	continue_button.add_theme_font_size_override("font_size",12)
	continue_button.add_theme_color_override("font_color",Color("#4f6455"))
	continue_button.add_theme_stylebox_override("normal",box(Color("#efe3ca"),Color("#b7a488"),7,6))
	form.add_child(continue_button)
	continue_button.pressed.connect(func(): cancelled.emit())

func character_card(caption: String, texture: Texture2D, group: ButtonGroup) -> Button:
	var button = Button.new()
	button.custom_minimum_size = Vector2(120,126)
	button.toggle_mode = true
	button.button_group = group
	button.add_theme_stylebox_override("normal",box(Color("#f7e7c9"),Color("#c5af88"),9,5))
	button.add_theme_stylebox_override("hover",box(Color("#e9e9cf"),Color("#8caa7a"),9,5))
	button.add_theme_stylebox_override("pressed",box(Color("#d8e7c5"),Color("#46846a"),9,5))
	var content = VBoxContainer.new()
	content.mouse_filter = Control.MOUSE_FILTER_IGNORE
	content.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	content.offset_top = 9
	content.offset_bottom = -8
	button.add_child(content)
	var image = TextureRect.new()
	image.texture = texture
	image.custom_minimum_size = Vector2(0,86)
	image.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	image.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	image.mouse_filter = Control.MOUSE_FILTER_IGNORE
	content.add_child(image)
	var caption_label = label(caption,14,Color("#405744"))
	caption_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	content.add_child(caption_label)
	return button

func label(value: String, size: int, color: Color) -> Label:
	var result = Label.new()
	result.text = value
	result.add_theme_font_size_override("font_size",size)
	result.add_theme_color_override("font_color",color)
	result.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return result

func box(fill: Color, border: Color, radius: int, margin: int) -> StyleBoxFlat:
	var style = StyleBoxFlat.new()
	style.bg_color = fill
	style.border_color = border
	style.set_border_width_all(2)
	style.set_corner_radius_all(radius)
	style.content_margin_left = margin
	style.content_margin_right = margin
	style.content_margin_top = margin
	style.content_margin_bottom = margin
	return style

func open_profile(profile: Dictionary):
	name_field.text = str(profile.get("name",""))
	selected_gender = str(profile.get("gender","male"))
	male_button.button_pressed = selected_gender != "female"
	female_button.button_pressed = selected_gender == "female"
	start_button.disabled = name_field.text.strip_edges().is_empty()
	start_button.text = "Charakter speichern" if not profile.is_empty() else "Abenteuer starten"
	continue_button.visible = not profile.is_empty()
	show()

func submit():
	var chosen_name = name_field.text.strip_edges()
	if not chosen_name.is_empty():
		name_field.release_focus()
		accepted.emit({"name":chosen_name,"gender":selected_gender})
