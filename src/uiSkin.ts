import { Color4 } from '@dcl/sdk/math'
import { UI_ASSETS, UI_ASSET_DIR, UiAsset, UiAssetInfo } from './uiAssets'

// Background props for a UI v2 texture: nine-slice for frames and buttons (corners keep their ornament while the centre
// stretches), plain stretch for icons, banners and overlays. Pass a colour to tint or fade it.
export function skin(name: UiAsset, tint: Color4 = Color4.White()) {
  const asset: UiAssetInfo = UI_ASSETS[name]
  const texture = { src: `${UI_ASSET_DIR}${name}.${asset.ext}`, filterMode: 'bi-linear' as const }
  return asset.slices
    ? { texture, textureMode: 'nine-slices' as const, textureSlices: { ...asset.slices }, color: tint }
    : { texture, textureMode: 'stretch' as const, color: tint }
}
export function uiAssetSize(name: UiAsset) { const { w, h } = UI_ASSETS[name]; return { w, h } }
