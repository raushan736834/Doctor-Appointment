import { useEffect, useState, useMemo } from "react";
import DoctorCard from "./DoctorCard";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { X, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { useApiService } from "../../hooks/useAuthWithAxios";
import "./DoctorDetails.css";

const DoctorDetails = () => {
  const param = useParams();
  
  const location = useLocation();
  const id = param.id || new URLSearchParams(location.search).get("keyword") || "";
  const api = useApiService();
  const doctorFromState = location.state && location.state.doctors;
  const flag = location.state && location.state.flag;
  
  const [doctors, setDoctors] = useState(doctorFromState || []);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  // Filter and Sort States
  const [filters, setFilters] = useState({
    city: ''
  });
  const [sortBy, setSortBy] = useState('relevance');

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 9;

  useEffect(() => {
    let active = true;
    setCurrentPage(1);
    setError(null);
    setLoading(false);
    if (Array.isArray(doctorFromState)) setDoctors(doctorFromState);
    else if (id) {
      setLoading(true);
      api.get("/api/public/search", {keyword:id})
        .then(result => { if (active) setDoctors(result.data || []); })
        .catch(err => { if (active) setError(err); })
        .finally(() => { if (active) setLoading(false); });
    } else navigate("/", {replace:true});
    return () => {active=false};
  }, [api, id, doctorFromState, navigate]);

  const handleFilterChange = (key, subKey, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setCurrentPage(1); // reset to page 1 on filter
  };

  const clearFilters = () => {
    setFilters({ city: '' });
    setSortBy('relevance');
    setCurrentPage(1);
  };

  const hasActiveFilters = () => {
    return !!filters.city;
  };

  // Filter and Sort Logic
  const filteredAndSortedDoctors = useMemo(() => {
    if (!doctors) return [];

    // Apply filters
    let filtered = doctors.filter(doctor => {
      if (filters.city && doctor.city?.toLowerCase() !== filters.city.toLowerCase()) {
        return false;
      }
      return true;
    });

    // Apply sorting
    if (sortBy) {
      filtered.sort((a, b) => {
        if (sortBy === 'experience') {
          return (b.experienceYears || 0) - (a.experienceYears || 0);
        } else if (sortBy === 'rating') {
          return (b.rating || 0) - (a.rating || 0);
        } else if (sortBy === 'price') {
          return (a.consultationFee || 0) - (b.consultationFee || 0);
        }
        return 0; // relevance (default)
      });
    }
    return filtered;
  }, [doctors, filters, sortBy]);

  // Pagination Logic
  const totalPages = Math.ceil(filteredAndSortedDoctors.length / itemsPerPage);
  const currentDoctors = filteredAndSortedDoctors.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handleBookAppointment = (appointmentData) => {
    const {doctorId, specialization} = appointmentData;
    navigate(`/specialist/${encodeURIComponent(specialization)}/${doctorId}`);
  };

  const handleCall = (doctor) => {
    if (doctor.phoneNumber) {
      window.open(`tel:${doctor.phoneNumber}`);
    } else {
      alert("Phone number not available");
    }
  };

  const handleMessage = (doctor) => {
    if (doctor.email) {
      window.open(`mailto:${doctor.email}`);
    } else {
      alert("Email not available");
    }
  };

  if (error) {
    return (
      <div className="dd-page">
        <div className="dd-no-results">
          <p className="text-red-600 font-medium">Error loading doctors: {error.message}</p>
          <button onClick={() => window.location.reload()} className="dd-no-results-btn">Try Again</button>
        </div>
      </div>
    );
  }

  return (
    <div className="dd-page">
      {/* Sticky Header */}
      <div className="dd-header">
        <div className="dd-header-inner">
          <div className="dd-summary">
            <span className="dd-summary-label">Showing results for</span>
            <h1 className="dd-summary-term">{id ? decodeURIComponent(id) : "All Doctors"}</h1>
          </div>

          <div className="flex items-center gap-6 flex-wrap">
            {/* Active Filters */}
            {hasActiveFilters() && (
              <div className="dd-filters">
                {filters.city && (
                  <div className="dd-filter-chip">
                    {filters.city}
                    <span className="dd-filter-remove" onClick={() => handleFilterChange('city', null, '')}>
                      <X size={14} />
                    </span>
                  </div>
                )}
                <button className="text-sm font-medium text-teal-600 hover:text-teal-700 underline" onClick={clearFilters}>
                  Clear All
                </button>
              </div>
            )}

            {/* Sort Dropdown */}
            <div className="dd-sort-wrap">
              <select 
                className="dd-sort-select" 
                value={sortBy} 
                onChange={(e) => { setSortBy(e.target.value); setCurrentPage(1); }}
              >
                <option value="relevance">Sort by: Relevance</option>
                <option value="experience">Experience: High to Low</option>
                <option value="rating">Rating: High to Low</option>
                <option value="price">Price: Low to High</option>
              </select>
              <ChevronDown size={16} className="dd-sort-icon" />
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="dd-content">
        {loading ? (
          /* Loading State */
          <div className="dd-grid">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="dd-skeleton">
                <div className="dd-skeleton-img"></div>
                <div className="dd-skeleton-body">
                  <div className="dd-skeleton-line dd-skeleton-title"></div>
                  <div className="dd-skeleton-line dd-skeleton-sub"></div>
                  <div className="dd-skeleton-line dd-skeleton-btn"></div>
                </div>
              </div>
            ))}
          </div>
        ) : filteredAndSortedDoctors.length === 0 ? (
          /* No Results State */
          <div className="dd-no-results">
            <svg className="dd-no-results-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
              <path d="M11 8a2 2 0 0 1 2 2c0 1.5-2 1.5-2 3"></path>
              <line x1="11" y1="16" x2="11.01" y2="16"></line>
            </svg>
            <h2 className="dd-no-results-title">No doctors found</h2>
            <p className="dd-no-results-sub">Try adjusting your filters or search with different keywords</p>
            {hasActiveFilters() && (
              <button className="dd-no-results-btn" onClick={clearFilters}>
                Clear all filters
              </button>
            )}
          </div>
        ) : (
          /* Results Grid */
          <>
            <div className="dd-grid">
              {currentDoctors.map((doctor) => (
                <DoctorCard
                  key={doctor.doctorId || doctor.id}
                  doctor={doctor}
                  
                  onBookAppointment={handleBookAppointment}
                  onViewProfile={handleBookAppointment}
                  onCall={handleCall}
                  onMessage={handleMessage}
                  className="h-full"
                />
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="dd-pagination">
                <button 
                  className="dd-page-btn" 
                  disabled={currentPage === 1}
                  onClick={() => { setCurrentPage(p => Math.max(1, p - 1)); window.scrollTo({top: 0, behavior: 'smooth'}); }}
                >
                  <ChevronLeft size={20} />
                </button>
                
                {[...Array(totalPages)].map((_, i) => {
                  const page = i + 1;
                  // Show current, first, last, and neighbors
                  if (page === 1 || page === totalPages || Math.abs(page - currentPage) <= 1) {
                    return (
                      <button 
                        key={page}
                        className={`dd-page-btn ${currentPage === page ? 'active' : ''}`}
                        onClick={() => { setCurrentPage(page); window.scrollTo({top: 0, behavior: 'smooth'}); }}
                      >
                        {page}
                      </button>
                    );
                  }
                  // Ellipsis
                  if (Math.abs(page - currentPage) === 2 && page !== 1 && page !== totalPages) {
                    return <span key={page} className="text-gray-400">...</span>;
                  }
                  return null;
                })}

                <button 
                  className="dd-page-btn" 
                  disabled={currentPage === totalPages}
                  onClick={() => { setCurrentPage(p => Math.min(totalPages, p + 1)); window.scrollTo({top: 0, behavior: 'smooth'}); }}
                >
                  <ChevronRight size={20} />
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default DoctorDetails;