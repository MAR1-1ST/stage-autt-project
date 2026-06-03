export default function EnConstruction({ title }) {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="bg-surface rounded-card p-10 w-full max-w-md text-center">
        <h1 className="font-poppins text-2xl text-text mb-2">{title}</h1>
        <p className="text-muted text-sm">Bientôt disponible</p>
      </div>
    </div>
  )
}
