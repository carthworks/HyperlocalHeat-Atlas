export function DioramaBase() {
  return (
    <group>
      {/* Sea disc */}
      <mesh position={[0, -1.15, 0]} receiveShadow>
        <cylinderGeometry args={[54, 54, 1.6, 96]} />
        <meshLambertMaterial color="#2f7f94" />
      </mesh>

      {/* Brass/wood rim */}
      <mesh position={[0, -0.1, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[54.4, 0.9, 12, 120]} />
        <meshLambertMaterial color="#b48a4a" />
      </mesh>

      {/* Diorama plinth */}
      <mesh position={[0, -4.6, 0]}>
        <cylinderGeometry args={[55, 50, 6, 96]} />
        <meshLambertMaterial color="#e7dcc6" />
      </mesh>
    </group>
  );
}
