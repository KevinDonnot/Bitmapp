#version 300 es
precision mediump float;

// COMPOSITOR: COMBINES THE SCREEN RESULTS OF UP TO 4 ENGINES (ONE TEXTURE EACH) INTO THE DISPLAYED COLOUR.
//   COLOR_COUNT 1: GRAYSCALE     3: RGB     4: CMYK (INK AMOUNTS, SIMULATED WITH A FOGRA39 TABLE)
// A VALUE OF -1 IN A TEXTURE MEANS "OUTSIDE THE IMAGE": THE GENERIC BACKGROUND IS DRAWN THERE.

in vec2 uv;
out vec3 fragColor;

uniform sampler2D image0;
uniform sampler2D image1;
uniform sampler2D image2;
uniform sampler2D image3;
uniform int color_count;
uniform int visible_count;  // NUMBER OF VISIBLE CHANNELS
uniform vec4 channel_mask;  // WHICH OF THE 4 CHANNELS ARE VISIBLE (> 0.5)
uniform float background_grey;

const float outside_zone_value = -1.0;

// COLOURS FROM A FOGRA39 SIMULATION IN PHOTOSHOP.
// INDEX = CYAN * 8 + MAGENTA * 4 + YELLOW * 2 + BLACK (EACH 0 OR 1). COMBINATIONS WITH BLACK ARE ALL BLACK.
const vec3 cmyk_table[16] = vec3[16](
	vec3(1.0, 1.0, 1.0),                               // WHITE
	vec3(0.0, 0.0, 0.0),                               // BLACK
	vec3(1.0, 0.9294117647, 0.0),                      // YELLOW
	vec3(0.0, 0.0, 0.0),                               // BLACK
	vec3(0.76862745098, 0.0, 0.47843137254),           // MAGENTA
	vec3(0.0, 0.0, 0.0),                               // BLACK
	vec3(0.76078431372, 0.05490196078, 0.10196078431), // RED
	vec3(0.0, 0.0, 0.0),                               // BLACK
	vec3(0.0, 0.61568627451, 0.87843137254),           // CYAN
	vec3(0.0, 0.0, 0.0),                               // BLACK
	vec3(0.15686274509, 0.58431372549, 0.28235294117), // GREEN
	vec3(0.0, 0.0, 0.0),                               // BLACK
	vec3(0.19607843137, 0.16862745098, 0.50196078431), // PURPLE
	vec3(0.0, 0.0, 0.0),                               // BLACK
	vec3(0.20784313725, 0.20784313725, 0.20784313725), // SOFT BLACK
	vec3(0.0, 0.0, 0.0));                              // BLACK

void main() {
	// IF THE FIRST ENGINE SAYS "OUTSIDE", DRAW THE GENERIC BACKGROUND.
	float value_0 = texture(image0, uv).r;
	if (value_0 == outside_zone_value) {
		fragColor = vec3(background_grey);
		return;
	}

	if (color_count == 1) {
		fragColor = vec3(value_0);
		return;
	}

	if (visible_count <= 0) {
		fragColor = vec3(background_grey);
		return;
	}

	// A SINGLE VISIBLE CHANNEL: SHOWN AS BLACK ON WHITE.
	if (visible_count == 1) {
		float value = -1.0;
		if (channel_mask.x > 0.5) {
			value = value_0;
		} else if (channel_mask.y > 0.5) {
			value = texture(image1, uv).r;
		} else if (channel_mask.z > 0.5) {
			value = texture(image2, uv).r;
		} else {
			value = texture(image3, uv).r;
		}

		if (value == outside_zone_value) {
			fragColor = vec3(background_grey);
			return;
		}

		float ink_presence = color_count == 4 ? 1.0 - value : value;
		fragColor = vec3(ink_presence >= 0.5 ? 0.0 : 1.0);
		return;
	}

	// SEVERAL VISIBLE CHANNELS. TEXTURES OF HIDDEN CHANNELS ARE NOT READ.
	if (color_count == 3) {
		float red = channel_mask.x > 0.5 ? value_0 : 0.0;
		float green = channel_mask.y > 0.5 ? texture(image1, uv).r : 0.0;
		float blue = channel_mask.z > 0.5 ? texture(image2, uv).r : 0.0;
		fragColor = vec3(red, green, blue);

	} else if (color_count == 4) {
		float cyan = channel_mask.x > 0.5 ? 1.0 - value_0 : 0.0;
		float magenta = channel_mask.y > 0.5 ? 1.0 - texture(image1, uv).r : 0.0;
		float yellow = channel_mask.z > 0.5 ? 1.0 - texture(image2, uv).r : 0.0;
		float black = channel_mask.w > 0.5 ? 1.0 - texture(image3, uv).r : 0.0;
		fragColor = cmyk_table[int(cyan * 8.0 + magenta * 4.0 + yellow * 2.0 + black)];
	}
}
