interface DashboardCardProps {
  title: string
  icon: string
}

function DashboardCard({ title, icon }: DashboardCardProps) {
  return (
    <div className="flex flex-col items-center justify-center cursor-pointer group">
      <div className="text-3xl mb-1 transition-transform group-hover:scale-110">
        {icon}
      </div>
      <p className="text-xs text-[#3E4A3D] font-medium">{title}</p>
    </div>
  )
}

export default DashboardCard