import { Canvas } from '@react-three/fiber';

// The scenes are decoration and take no clicks. With its pointer events the library fails when a visitor leaves a page
// before the scene is drawn: React has already let go of the element that should receive them.
export default function SceneCanvas(props) {
  return <Canvas events={null} {...props} />;
}
