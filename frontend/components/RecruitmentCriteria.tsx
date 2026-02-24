/**
 * Recruitment Criteria Component
 * Allows admins to set custom scoring weightages for job postings
 */

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Plus, Trash2, GraduationCap, Briefcase, Code, Star, TrendingUp } from 'lucide-react';

export interface RecruitmentCriteria {
  education: {
    enabled: boolean;
    tier1Colleges: { weight: number; examples: string };
    tier2Colleges: { weight: number; examples: string };
    tier3Colleges: { weight: number; examples: string };
    otherColleges: { weight: number };
  };
  experience: {
    enabled: boolean;
    minYears: number;
    maxPoints: number;
    pointsPerYear: number;
  };
  projects: {
    enabled: boolean;
    githubVerified: { weight: number };
    originalProjects: { weight: number };
    tutorialProjects: { penalty: number };
  };
  skills: {
    enabled: boolean;
    requiredSkills: { skill: string; weight: number }[];
    bonusSkills: { skill: string; weight: number }[];
  };
  certifications: {
    enabled: boolean;
    weightPerCert: number;
    preferredCerts: string[];
  };
  customCriteria: {
    name: string;
    weight: number;
    description: string;
  }[];
}

export const defaultCriteria: RecruitmentCriteria = {
  education: {
    enabled: true,
    tier1Colleges: { weight: 15, examples: 'IIT, NIT, BITS' },
    tier2Colleges: { weight: 10, examples: 'Top State Universities' },
    tier3Colleges: { weight: 5, examples: 'Accredited Universities' },
    otherColleges: { weight: 0 },
  },
  experience: {
    enabled: true,
    minYears: 0,
    maxPoints: 20,
    pointsPerYear: 5,
  },
  projects: {
    enabled: true,
    githubVerified: { weight: 15 },
    originalProjects: { weight: 10 },
    tutorialProjects: { penalty: -5 },
  },
  skills: {
    enabled: true,
    requiredSkills: [],
    bonusSkills: [],
  },
  certifications: {
    enabled: false,
    weightPerCert: 5,
    preferredCerts: [],
  },
  customCriteria: [],
};

interface RecruitmentCriteriaEditorProps {
  criteria: RecruitmentCriteria;
  onChange: (criteria: RecruitmentCriteria) => void;
}

export function RecruitmentCriteriaEditor({ criteria, onChange }: RecruitmentCriteriaEditorProps) {
  const updateCriteria = (path: string, value: unknown) => {
    const keys = path.split('.');
    const newCriteria = JSON.parse(JSON.stringify(criteria));
    let current: Record<string, unknown> = newCriteria;
    
    for (let i = 0; i < keys.length - 1; i++) {
      current = current[keys[i]] as Record<string, unknown>;
    }
    current[keys[keys.length - 1]] = value;
    
    onChange(newCriteria);
  };

  const addRequiredSkill = () => {
    const newSkills = [...criteria.skills.requiredSkills, { skill: '', weight: 10 }];
    updateCriteria('skills.requiredSkills', newSkills);
  };

  const removeRequiredSkill = (index: number) => {
    const newSkills = criteria.skills.requiredSkills.filter((_, i) => i !== index);
    updateCriteria('skills.requiredSkills', newSkills);
  };

  const addCustomCriteria = () => {
    const newCustom = [...criteria.customCriteria, { name: '', weight: 5, description: '' }];
    updateCriteria('customCriteria', newCustom);
  };

  const removeCustomCriteria = (index: number) => {
    const newCustom = criteria.customCriteria.filter((_, i) => i !== index);
    updateCriteria('customCriteria', newCustom);
  };

  const totalWeight = 
    (criteria.education.enabled ? Math.max(criteria.education.tier1Colleges.weight, criteria.education.tier2Colleges.weight, criteria.education.tier3Colleges.weight) : 0) +
    (criteria.experience.enabled ? criteria.experience.maxPoints : 0) +
    (criteria.projects.enabled ? criteria.projects.githubVerified.weight + criteria.projects.originalProjects.weight : 0) +
    criteria.skills.requiredSkills.reduce((sum, s) => sum + s.weight, 0) +
    criteria.customCriteria.reduce((sum, c) => sum + c.weight, 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Recruitment Scoring Criteria</h3>
          <p className="text-sm text-gray-600">Customize how candidates are evaluated for this position</p>
        </div>
        <div className="text-right">
          <div className="text-2xl font-bold text-purple-600">{totalWeight}</div>
          <div className="text-xs text-gray-500">Total Points</div>
        </div>
      </div>

      {/* Education */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <GraduationCap className="h-5 w-5 text-purple-600" />
              <CardTitle className="text-base">Education Background</CardTitle>
            </div>
            <input
              type="checkbox"
              checked={criteria.education.enabled}
              onChange={(e) => updateCriteria('education.enabled', e.target.checked)}
              className="h-4 w-4"
            />
          </div>
        </CardHeader>
        {criteria.education.enabled && (
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-sm">Tier 1 Colleges (e.g., IIT, NIT)</Label>
                <Input
                  type="number"
                  value={criteria.education.tier1Colleges.weight}
                  onChange={(e) => updateCriteria('education.tier1Colleges.weight', parseInt(e.target.value))}
                  placeholder="Points"
                  className="mt-1"
                />
              </div>
              <div>
                <Label className="text-sm">Examples</Label>
                <Input
                  value={criteria.education.tier1Colleges.examples}
                  onChange={(e) => updateCriteria('education.tier1Colleges.examples', e.target.value)}
                  placeholder="IIT, NIT, BITS"
                  className="mt-1"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-sm">Tier 2 Colleges</Label>
                <Input
                  type="number"
                  value={criteria.education.tier2Colleges.weight}
                  onChange={(e) => updateCriteria('education.tier2Colleges.weight', parseInt(e.target.value))}
                  className="mt-1"
                />
              </div>
              <div>
                <Label className="text-sm">Examples</Label>
                <Input
                  value={criteria.education.tier2Colleges.examples}
                  onChange={(e) => updateCriteria('education.tier2Colleges.examples', e.target.value)}
                  placeholder="Top State Universities"
                  className="mt-1"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-sm">Tier 3 Colleges</Label>
                <Input
                  type="number"
                  value={criteria.education.tier3Colleges.weight}
                  onChange={(e) => updateCriteria('education.tier3Colleges.weight', parseInt(e.target.value))}
                  className="mt-1"
                />
              </div>
              <div>
                <Label className="text-sm">Examples</Label>
                <Input
                  value={criteria.education.tier3Colleges.examples}
                  onChange={(e) => updateCriteria('education.tier3Colleges.examples', e.target.value)}
                  placeholder="Accredited Universities"
                  className="mt-1"
                />
              </div>
            </div>
          </CardContent>
        )}
      </Card>

      {/* Experience */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Briefcase className="h-5 w-5 text-blue-600" />
              <CardTitle className="text-base">Work Experience</CardTitle>
            </div>
            <input
              type="checkbox"
              checked={criteria.experience.enabled}
              onChange={(e) => updateCriteria('experience.enabled', e.target.checked)}
              className="h-4 w-4"
            />
          </div>
        </CardHeader>
        {criteria.experience.enabled && (
          <CardContent className="space-y-4">
            <div className="grid grid-cols-3 gap-4">
              <div>
                <Label className="text-sm">Min Years Required</Label>
                <Input
                  type="number"
                  value={criteria.experience.minYears}
                  onChange={(e) => updateCriteria('experience.minYears', parseInt(e.target.value))}
                  className="mt-1"
                />
              </div>
              <div>
                <Label className="text-sm">Points Per Year</Label>
                <Input
                  type="number"
                  value={criteria.experience.pointsPerYear}
                  onChange={(e) => updateCriteria('experience.pointsPerYear', parseInt(e.target.value))}
                  className="mt-1"
                />
              </div>
              <div>
                <Label className="text-sm">Max Points</Label>
                <Input
                  type="number"
                  value={criteria.experience.maxPoints}
                  onChange={(e) => updateCriteria('experience.maxPoints', parseInt(e.target.value))}
                  className="mt-1"
                />
              </div>
            </div>
          </CardContent>
        )}
      </Card>

      {/* Projects */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Code className="h-5 w-5 text-green-600" />
              <CardTitle className="text-base">Projects & Portfolio</CardTitle>
            </div>
            <input
              type="checkbox"
              checked={criteria.projects.enabled}
              onChange={(e) => updateCriteria('projects.enabled', e.target.checked)}
              className="h-4 w-4"
            />
          </div>
        </CardHeader>
        {criteria.projects.enabled && (
          <CardContent className="space-y-4">
            <div className="grid grid-cols-3 gap-4">
              <div>
                <Label className="text-sm">GitHub Verified Projects</Label>
                <Input
                  type="number"
                  value={criteria.projects.githubVerified.weight}
                  onChange={(e) => updateCriteria('projects.githubVerified.weight', parseInt(e.target.value))}
                  className="mt-1"
                  placeholder="Points per verified project"
                />
              </div>
              <div>
                <Label className="text-sm">Original Projects</Label>
                <Input
                  type="number"
                  value={criteria.projects.originalProjects.weight}
                  onChange={(e) => updateCriteria('projects.originalProjects.weight', parseInt(e.target.value))}
                  className="mt-1"
                  placeholder="Points per original project"
                />
              </div>
              <div>
                <Label className="text-sm">Tutorial Projects (Penalty)</Label>
                <Input
                  type="number"
                  value={criteria.projects.tutorialProjects.penalty}
                  onChange={(e) => updateCriteria('projects.tutorialProjects.penalty', parseInt(e.target.value))}
                  className="mt-1"
                  placeholder="Negative points"
                />
              </div>
            </div>
          </CardContent>
        )}
      </Card>

      {/* Required Skills */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Star className="h-5 w-5 text-yellow-600" />
              <CardTitle className="text-base">Required Skills</CardTitle>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={criteria.skills.enabled}
                onChange={(e) => updateCriteria('skills.enabled', e.target.checked)}
                className="h-4 w-4"
              />
            </div>
          </div>
        </CardHeader>
        {criteria.skills.enabled && (
          <CardContent className="space-y-3">
            {criteria.skills.requiredSkills.map((skill, index) => (
              <div key={index} className="flex gap-2 items-end">
                <div className="flex-1">
                  <Label className="text-sm">Skill Name</Label>
                  <Input
                    value={skill.skill}
                    onChange={(e) => {
                      const newSkills = [...criteria.skills.requiredSkills];
                      newSkills[index].skill = e.target.value;
                      updateCriteria('skills.requiredSkills', newSkills);
                    }}
                    placeholder="e.g., React, Python"
                    className="mt-1"
                  />
                </div>
                <div className="w-32">
                  <Label className="text-sm">Weight</Label>
                  <Input
                    type="number"
                    value={skill.weight}
                    onChange={(e) => {
                      const newSkills = [...criteria.skills.requiredSkills];
                      newSkills[index].weight = parseInt(e.target.value);
                      updateCriteria('skills.requiredSkills', newSkills);
                    }}
                    className="mt-1"
                  />
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => removeRequiredSkill(index)}
                  className="text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={addRequiredSkill}
              className="w-full"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Required Skill
            </Button>
          </CardContent>
        )}
      </Card>

      {/* Custom Criteria */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-orange-600" />
            <CardTitle className="text-base">Custom Criteria</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {criteria.customCriteria.map((custom, index) => (
            <div key={index} className="space-y-2 p-3 border rounded-lg">
              <div className="flex gap-2">
                <Input
                  value={custom.name}
                  onChange={(e) => {
                    const newCustom = [...criteria.customCriteria];
                    newCustom[index].name = e.target.value;
                    updateCriteria('customCriteria', newCustom);
                  }}
                  placeholder="Criteria name (e.g., Leadership)"
                  className="flex-1"
                />
                <Input
                  type="number"
                  value={custom.weight}
                  onChange={(e) => {
                    const newCustom = [...criteria.customCriteria];
                    newCustom[index].weight = parseInt(e.target.value);
                    updateCriteria('customCriteria', newCustom);
                  }}
                  placeholder="Weight"
                  className="w-24"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => removeCustomCriteria(index)}
                  className="text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
              <Input
                value={custom.description}
                onChange={(e) => {
                  const newCustom = [...criteria.customCriteria];
                  newCustom[index].description = e.target.value;
                  updateCriteria('customCriteria', newCustom);
                }}
                placeholder="Description (optional)"
              />
            </div>
          ))}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addCustomCriteria}
            className="w-full"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Custom Criteria
          </Button>
        </CardContent>
      </Card>

      {/* Summary */}
      <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
        <h4 className="font-semibold text-purple-900 mb-2">Scoring Summary</h4>
        <div className="grid grid-cols-2 gap-2 text-sm">
          {criteria.education.enabled && (
            <div className="flex justify-between">
              <span className="text-purple-700">Education (max):</span>
              <span className="font-semibold">{Math.max(criteria.education.tier1Colleges.weight, criteria.education.tier2Colleges.weight, criteria.education.tier3Colleges.weight)} pts</span>
            </div>
          )}
          {criteria.experience.enabled && (
            <div className="flex justify-between">
              <span className="text-purple-700">Experience (max):</span>
              <span className="font-semibold">{criteria.experience.maxPoints} pts</span>
            </div>
          )}
          {criteria.projects.enabled && (
            <div className="flex justify-between">
              <span className="text-purple-700">Projects:</span>
              <span className="font-semibold">{criteria.projects.githubVerified.weight + criteria.projects.originalProjects.weight} pts</span>
            </div>
          )}
          {criteria.skills.enabled && criteria.skills.requiredSkills.length > 0 && (
            <div className="flex justify-between">
              <span className="text-purple-700">Skills:</span>
              <span className="font-semibold">{criteria.skills.requiredSkills.reduce((sum, s) => sum + s.weight, 0)} pts</span>
            </div>
          )}
        </div>
        <div className="mt-3 pt-3 border-t border-purple-300 flex justify-between font-bold text-purple-900">
          <span>Total Possible Score:</span>
          <span>{totalWeight} points</span>
        </div>
      </div>
    </div>
  );
}
