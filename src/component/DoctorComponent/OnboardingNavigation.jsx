import { ChevronLeft, ChevronRight, Check } from "lucide-react";

export default function OnboardingNavigation({
  currentStep,
  steps,
  prevStep,
  handleSubmitApplication,
  canSubmitApplication,
  isSubmitting,
  submitError,
  nextStep,
}) {
  return (
    <div className="px-8 py-6 border-t border-gray-100 bg-gray-50 rounded-b-xl">
      <div className="flex justify-between items-center">
        {/* Show Previous button only if not on review step */}
        {currentStep !== steps.length ? (
          <button
            type="button"
            onClick={prevStep}
            disabled={currentStep === 1}
            className={`flex items-center px-3 sm:px-6 py-3 rounded-lg font-medium transition-all duration-200  ${
              currentStep === 1
                ? "text-gray-400 cursor-not-allowed"
                : "text-white hover:bg-blue-700 bg-blue-600"
            }`}
          >
            <ChevronLeft className="w-5 h-5 mr-2" />
            <span className="hidden sm:block">Previous</span>
          </button>
        ) : (
          <div></div> // Empty div to maintain layout spacing
        )}

        <div className="text-sm text-gray-500">
          Step {currentStep} of {steps.length}
        </div>

        {currentStep === steps.length ? (
          <div className="flex flex-col items-end">
            <button
              type="button"
              onClick={handleSubmitApplication}
              disabled={!canSubmitApplication || isSubmitting}
              className={`flex items-center px-3 sm:px-8 py-3 rounded-lg font-medium transition-all duration-200 shadow-md ${
                canSubmitApplication && !isSubmitting
                  ? "bg-green-600 text-white hover:bg-green-700 hover:shadow-lg cursor-pointer"
                  : "bg-gray-400 text-gray-200 cursor-not-allowed opacity-60"
              }`}
            >
              {isSubmitting ? (
                <>
                  <span className="hidden sm:block">Submitting...</span>
                  <div className="w-5 h-5 ml-2 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                </>
              ) : (
                <>
                  <span className="hidden sm:block">Submit Application</span>
                  <Check className="w-5 h-5 ml-2" />
                </>
              )}
            </button>
            {submitError && <p className="text-red-600 text-xs mt-2 text-right max-w-xs">{submitError}</p>}
          </div>
        ) : (
          <button
            type="button"
            onClick={nextStep}
            className="flex items-center px-3 sm:px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-all duration-200 shadow-md hover:shadow-lg"
          >
            <span className="hidden sm:block">Next</span>
            <ChevronRight className="w-5 h-5 ml-2" />
          </button>
        )}
      </div>
    </div>
  );
}
