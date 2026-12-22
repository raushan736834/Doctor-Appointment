import React from "react";
import { Check } from "lucide-react";

export default function OnboardingProgress({ steps, currentStep }) {
  return (
    <>
      {" "}
      {/* Progress Steps - Mobile View */}
      <div className="mb-8 block sm:hidden">
        <div className="flex justify-center">
          <div className="flex flex-col items-center">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 rounded-full flex items-center justify-center bg-blue-600 text-white shadow-lg scale-110">
                {steps[currentStep - 1].icon &&
                  React.createElement(steps[currentStep - 1].icon, {
                    className: "w-6 h-6",
                  })}
              </div>
            </div>
            <div className="mt-3 text-center">
              <p className="text-lg font-medium text-gray-900">{steps[currentStep - 1].title}</p>
              <p className="text-sm text-gray-600">{steps[currentStep - 1].description}</p>
            </div>
          </div>
        </div>
      </div>
      {/* Progress Steps - Desktop View */}
      <div className="mb-8 hidden sm:block">
        <div className="flex items-center justify-between relative">
          <div className="absolute top-5 left-0 right-0 h-0.5 bg-gray-200 -z-10">
            <div
              className="h-full bg-blue-600 transition-all duration-500 ease-out"
              style={{
                width: `${((currentStep - 1) / (steps.length - 1)) * 100}%`,
              }}
            />
          </div>

          {steps.map((step) => (
            <div key={step.id} className="flex flex-col items-center group">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300 ${
                  currentStep === step.id
                    ? "bg-blue-600 text-white shadow-lg scale-110"
                    : currentStep > step.id
                      ? "bg-green-500 text-white shadow-md"
                      : "bg-gray-200 text-gray-400"
                }`}
              >
                {currentStep > step.id ? <Check className="w-5 h-5" /> : <step.icon className="w-5 h-5" />}
              </div>
              <div className="mt-2 text-center">
                <p
                  className={`text-sm font-medium ${
                    currentStep >= step.id ? "text-gray-900" : "text-gray-400"
                  }`}
                >
                  {step.title}
                </p>
                <p className="text-xs text-gray-500">{step.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
