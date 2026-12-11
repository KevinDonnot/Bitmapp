#version 300 es
precision highp float;
precision highp int;

flat in uint cell_id;
layout(location = 0) out uint out_cell;

void main() {
	out_cell = cell_id;
}
