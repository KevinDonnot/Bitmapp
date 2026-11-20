///////// HELPER FUNCTIONS ///////////////
#define inch_to_mm 25.4

vec2 process_uv(vec2 uv_in) {
	float image_zoom_size_x = scale * format.x / (format.x / image_width);
	float image_zoom_size_y = scale * format.y / (format.y / image_height);
	
	float in_x = input_origin[0] ;
	float in_y = input_origin[1];
	
	float out_x = output_zone[0];
	float out_y = canvas_height - output_zone[1];
	float out_w = output_zone[2];
	float out_h = output_zone[3];
	
	out_x = out_x / (canvas_width);
	out_y = out_y / (canvas_height);
	out_w = out_w / (canvas_width);
	out_h = out_h / (canvas_height);
	
	vec2 uv_coord = vec2(-1.0,-1.0);
	
	if (uv_in.x > out_x && uv_in.x < out_x+out_w) {
		if (uv_in.y < out_y && uv_in.y > out_y-out_h) {
	
			float uv_x = (uv_in.x - out_x) * (canvas_width / (image_zoom_size_x)) + 1.0;
			uv_x += (in_x / image_zoom_size_x) * scale ;
		
	
			float uv_y = (uv_in.y - out_y) * (canvas_height / (image_zoom_size_y)) + 1.0 ;
			uv_y -= (in_y / image_zoom_size_y) * scale ;
	
			
			uv_coord = vec2(uv_x, uv_y);
		}
	}
	uv_coord.x -= 1.;
	return uv_coord;
}


float get_angle(int color_count, int color_id, float angle, float angle_r, float angle_g, float angle_b, float angle_c, float angle_m, float angle_y, float angle_k) {
	float screen_angle = angle;

   	if (color_count == 3) {
		if (color_id == 0) {
			screen_angle = angle_r;
		} else if (color_id == 1) {
			screen_angle = angle_g;
		} else if (color_id == 2) {
			screen_angle = angle_b;
		}
	} else if (color_count == 4) {
		if (color_id == 0) {
			screen_angle = angle_c;
		} else if (color_id == 1) {
			screen_angle = angle_m;
		} else if (color_id == 2) {
			screen_angle = angle_y;
		} else if (color_id == 3) {
			screen_angle = angle_k;
		}
	}
/*
	// ANGLE CORRECTION FOR MOIRÉS
	if (screen_angle > 0.77 && screen_angle < 0.810 ) {
		screen_angle = 0.802851456; // 46 deg
	}

	if (screen_angle > 2.35 && screen_angle < 2.36 ) {
		screen_angle = 2.37364778; // 136 deg
	}

	if (screen_angle < 0.01) {
		//screen_angle = 0.0174532925; // 1 deg
	}

	if (screen_angle > 1.57 && screen_angle < 1.58 ) {
		screen_angle = 1.58824962; // 91 deg
	}

	if (screen_angle > 3.14) {
		screen_angle = 3.12413936; // 179 deg
	}
	*/
	return screen_angle;
}




float gain(float x, float k) {
    float a = 0.5 * pow(2.0 * ((x < 0.5) ? x : 1.0 - x), k);
    return (x < 0.5) ? a : 1.0 - a;
}


mat2 rot (float a) {
	float c=cos(a), s=sin(a);
	return mat2(c,-s,s,c);
}

// Dave Hoskins

//https://www.shadertoy.com/view/ttc3zr
uvec2 murmurHash22(uvec2 src) {
    const uint M = 0x5bd1e995u;
    uvec2 h = uvec2(1190494759u, 2147483647u);
    src *= M; src ^= src>>24u; src *= M;
    h *= M; h ^= src.x; h *= M; h ^= src.y;
    h ^= h>>13u; h *= M; h ^= h>>15u;
    return h;
}

// 2 outputs, 2 inputs
vec2 hash22(vec2 src) {
    uvec2 h = murmurHash22(floatBitsToUint(src));
    return uintBitsToFloat(h & 0x007fffffu | 0x3f800000u) - 1.0;
   //return src;
}

uint murmurHash12(uvec2 src) {
    const uint M = 0x5bd1e995u;
    uint h = 1190494759u;
    src *= M; src ^= src>>24u; src *= M;
    h *= M; h ^= src.x; h *= M; h ^= src.y;
    h ^= h>>13u; h *= M; h ^= h>>15u;
    return h;
}

// 1 output, 2 inputs
float hash12(vec2 src) {
    uint h = murmurHash12(floatBitsToUint(src));
    return uintBitsToFloat(h & 0x007fffffu | 0x3f800000u) - 1.0;
}

uvec4 murmurHash44(uvec4 src) {
    const uint M = 0x5bd1e995u;
    uvec4 h = uvec4(1190494759u, 2147483647u, 3559788179u, 179424673u);
    src *= M; src ^= src>>24u; src *= M;
    h *= M; h ^= src.x; h *= M; h ^= src.y; h *= M; h ^= src.z; h *= M; h ^= src.w;
    h ^= h>>13u; h *= M; h ^= h>>15u;
    return h;
}

// 4 outputs, 4 inputs
vec4 hash44(vec4 src) {
    uvec4 h = murmurHash44(floatBitsToUint(src));
    return uintBitsToFloat(h & 0x007fffffu | 0x3f800000u) - 1.0;
}


///////////////////////////
///////////////////////////
float map(float value, float inMin, float inMax, float outMin, float outMax) {
  return outMin + (outMax - outMin) * (value - inMin) / (inMax - inMin);
}

///////////////////////////
///////////////////////////
//https://www.shadertoy.com/view/Xltfzj
float blured_texture_fort(sampler2D image, vec2 uv, float radius, float directions, float quality) {
	float pi = 6.28318530718; // Pi*2
	// GAUSSIAN BLUR SETTINGS }}}
	
	vec2 aspect = vec2(format.x/format.y,1);

	vec2 radius2 = radius/format;
	radius2 /= aspect;
	//radius = radius / format;
	float color = texture(image, uv).r;
	
	for( float d=0.0; d<pi; d+=pi/directions) {
		for(float i=1.0/quality; i<=1.0001; i+=1.0/quality) {
			color += texture(image, uv + vec2(cos(d),sin(d)) * (radius2*i) ).r;		
	    }
	}
	
	color /= quality * directions;
	return color;
}


////////////////////////////////////////
//https://www.shadertoy.com/view/ltScRG

vec4 blur(sampler2D image, vec2 uv, vec2 scale, int samples) {
   	int LOD = 2;
   	int sLOD = 1 << LOD;
	float sigma = float(samples) * .25;

    vec4 O = vec4(0);  
    int s = samples/sLOD;
    
    for ( int i = 0; i < s*s; i++ ) {

        vec2 d = vec2(i%s, i/s)*float(sLOD) - float(samples)/2.;
        float gaussian = exp( -.5* dot(d/=sigma,d) ) / ( 6.28318530718 * sigma*sigma );
        O += gaussian * textureLod(image, uv + scale * d , float(LOD) );
    }
    
    return O / O.a;
}




