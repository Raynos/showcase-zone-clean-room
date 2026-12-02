"""Preserve a second UV layer for the interchangeable skins of the town cast."""

import numpy as np
from people import folk_hair, skin_atlas


def finish_atlas(model, mesh, rgba):
    rgba = folk_hair.finish_atlas(model, mesh, rgba)
    original = mesh.uv_layers.active_index
    layer = mesh.uv_layers.new(name="FaceCharts", do_init=False)
    # Faces that use the ordinary wardrobe paint have a negative first coordinate.
    uv = np.full((len(mesh.loops), 2), -1, dtype=np.float32)
    ids = np.asarray(model.v_tco)[:, 0].astype(int)
    registered = np.asarray(model.p_type)[model.v_prim] == skin_atlas.HEAD_PRIMITIVE
    charts = skin_atlas.face_charts()
    for poly in mesh.polygons:
        if registered[poly.vertices[0]]:
            corners = ids[list(poly.vertices)]
            chart = charts[tuple(sorted(corners))]
            uv[poly.loop_start:poly.loop_start+poly.loop_total] = [chart[i] for i in corners]
    layer.data.foreach_set("uv", uv.ravel())
    mesh.uv_layers.active_index = original
    return rgba
