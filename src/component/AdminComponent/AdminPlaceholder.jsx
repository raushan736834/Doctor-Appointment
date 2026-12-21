const AdminPlaceholder = ({ title, description }) => {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
        <p className="text-sm text-gray-500 mt-0.5">{description}</p>
      </div>
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm flex flex-col items-center justify-center py-24 text-center">
        <div className="w-16 h-16 rounded-2xl bg-blue-50 flex items-center justify-center mb-4">
          <span className="text-3xl">🚧</span>
        </div>
        <h2 className="text-lg font-bold text-gray-700">{title}</h2>
        <p className="text-sm text-gray-400 mt-2 max-w-xs">
          This section is under development. Check back soon!
        </p>
      </div>
    </div>
  );
};

export default AdminPlaceholder;
