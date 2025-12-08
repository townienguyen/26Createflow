
import React from 'react';
import { WorkflowStep } from '../types';

interface Props {
  currentStep: WorkflowStep;
}

const steps = [
  { id: WorkflowStep.INPUT, label: 'Brief Input' },
  { id: WorkflowStep.ANALYSIS, label: 'AI Strategy' },
  { id: WorkflowStep.IDEATION, label: 'Creative Concept' },
  { id: WorkflowStep.VISUALIZATION, label: 'Visualizing' },
  { id: WorkflowStep.OUTPUT, label: 'Final Output' },
];

export const WorkflowStepper: React.FC<Props> = ({ currentStep }) => {
  return (
    <div className="w-full py-8 mb-8">
      <div className="relative flex justify-between items-center max-w-5xl mx-auto px-4">
        {/* Background Line */}
        <div className="absolute top-1/2 left-0 w-full h-0.5 bg-white/10 -z-10 rounded-full"></div>
        
        {/* Progress Line */}
        <div 
          className="absolute top-1/2 left-0 h-0.5 bg-gradient-to-r from-indigo-500 to-pink-500 -z-10 rounded-full transition-all duration-700 ease-in-out"
          style={{ width: `${(currentStep / (steps.length - 1)) * 100}%` }}
        ></div>

        {steps.map((step, index) => {
          const isActive = currentStep >= step.id;
          const isCurrent = currentStep === step.id;
          
          const activeColor = 'bg-indigo-600 border-indigo-500 shadow-[0_0_15px_rgba(99,102,241,0.5)]';
          const currentColor = 'border-pink-500 shadow-[0_0_20px_rgba(236,72,153,0.6)]';

          return (
            <div key={step.id} className="relative group">
              <div 
                className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm transition-all duration-500 border-2
                  ${isActive 
                    ? `${activeColor} text-white` 
                    : 'bg-[#0a0a0a] border-white/20 text-slate-500'}
                  ${isCurrent ? `scale-125 ${currentColor}` : ''}
                `}
              >
                {isActive ? (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                ) : (
                  <span>{index + 1}</span>
                )}
              </div>
              
              <div className={`absolute -bottom-8 left-1/2 transform -translate-x-1/2 whitespace-nowrap text-xs font-semibold tracking-wide transition-colors duration-300
                ${isActive ? 'text-white' : 'text-slate-600'}
              `}>
                {step.label}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
