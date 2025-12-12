import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Activity, Users } from "lucide-react"

export function LifestyleForm({ formData, setFormData }: any) {
    const lifestyle = formData.lifestyle || {}
    const sdoh = formData.socialDeterminants || {}

    const handleLifestyleChange = (field: string, value: string) => {
        setFormData((prev: any) => ({
            ...prev,
            lifestyle: {
                ...prev.lifestyle,
                [field]: value
            }
        }))
    }

    const handleSDOHChange = (field: string, value: string) => {
        setFormData((prev: any) => ({
            ...prev,
            socialDeterminants: {
                ...prev.socialDeterminants,
                [field]: value
            }
        }))
    }

    return (
        <div className="space-y-6 h-[400px] overflow-y-auto pr-2">
            <Card>
                <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                        <Activity className="h-4 w-4 text-[#FF6B35]" />
                        Lifestyle Factors
                    </CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <Label>Dietary Habits</Label>
                        <Select value={lifestyle.dietaryHabits} onValueChange={(val) => handleLifestyleChange("dietaryHabits", val)}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select diet type" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="balanced">Balanced</SelectItem>
                                <SelectItem value="vegetarian">Vegetarian</SelectItem>
                                <SelectItem value="vegan">Vegan</SelectItem>
                                <SelectItem value="keto">Keto</SelectItem>
                                <SelectItem value="paleo">Paleo</SelectItem>
                                <SelectItem value="high-sugar">High Sugar</SelectItem>
                                <SelectItem value="fast-food">Fast Food Heavy</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <Label>Exercise Frequency</Label>
                        <Select value={lifestyle.exerciseFrequency} onValueChange={(val) => handleLifestyleChange("exerciseFrequency", val)}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select frequency" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="sedentary">Sedentary (None)</SelectItem>
                                <SelectItem value="light">Light (1-2 times/week)</SelectItem>
                                <SelectItem value="moderate">Moderate (3-4 times/week)</SelectItem>
                                <SelectItem value="active">Active (5+ times/week)</SelectItem>
                                <SelectItem value="athlete">Athlete (Daily intense)</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <Label>Smoking Status</Label>
                        <Select value={lifestyle.smokingStatus} onValueChange={(val) => handleLifestyleChange("smokingStatus", val)}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select status" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="never">Never Smoked</SelectItem>
                                <SelectItem value="former">Former Smoker</SelectItem>
                                <SelectItem value="current">Current Smoker</SelectItem>
                                <SelectItem value="vaping">Vaping/E-cigarettes</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <Label>Alcohol Consumption</Label>
                        <Select value={lifestyle.alcoholConsumption} onValueChange={(val) => handleLifestyleChange("alcoholConsumption", val)}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select consumption" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="none">None</SelectItem>
                                <SelectItem value="occasional">Occasional (Social)</SelectItem>
                                <SelectItem value="moderate">Moderate (1-2 drinks/day)</SelectItem>
                                <SelectItem value="heavy">Heavy (3+ drinks/day)</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <Label>Sleep Duration</Label>
                        <Select value={lifestyle.sleepDuration} onValueChange={(val) => handleLifestyleChange("sleepDuration", val)}>
                            <SelectTrigger>
                                <SelectValue placeholder="Average hours per night" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="less-than-4">Less than 4 hours</SelectItem>
                                <SelectItem value="4-6">4-6 hours</SelectItem>
                                <SelectItem value="6-8">6-8 hours (Recommended)</SelectItem>
                                <SelectItem value="8-plus">More than 8 hours</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <Label>Stress Level</Label>
                        <Select value={lifestyle.stressLevel} onValueChange={(val) => handleLifestyleChange("stressLevel", val)}>
                            <SelectTrigger>
                                <SelectValue placeholder="Self-reported stress" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="low">Low</SelectItem>
                                <SelectItem value="moderate">Moderate</SelectItem>
                                <SelectItem value="high">High</SelectItem>
                                <SelectItem value="severe">Severe</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                        <Users className="h-4 w-4 text-[#FF6B35]" />
                        Social Determinants of Health (SDOH)
                    </CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <Label>Housing Status</Label>
                        <Select value={sdoh.housingStatus} onValueChange={(val) => handleSDOHChange("housingStatus", val)}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select housing status" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="stable">Stable Housing</SelectItem>
                                <SelectItem value="temporary">Temporary / Staying with others</SelectItem>
                                <SelectItem value="risk-homelessness">At risk of homelessness</SelectItem>
                                <SelectItem value="homeless">Homeless</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <Label>Financial Stability</Label>
                        <Select value={sdoh.financialStability} onValueChange={(val) => handleSDOHChange("financialStability", val)}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select financial status" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="stable">Financially Stable</SelectItem>
                                <SelectItem value="strained">Financially Strained</SelectItem>
                                <SelectItem value="distress">In Financial Distress</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <Label>Transportation Access</Label>
                        <Select value={sdoh.transportationAccess} onValueChange={(val) => handleSDOHChange("transportationAccess", val)}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select access level" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="reliable">Reliable Personal Vehicle</SelectItem>
                                <SelectItem value="public-transit">Reliable Public Transit</SelectItem>
                                <SelectItem value="unreliable">Unreliable / Limited Access</SelectItem>
                                <SelectItem value="none">No Access</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <Label>Food Security</Label>
                        <Select value={sdoh.foodSecurity} onValueChange={(val) => handleSDOHChange("foodSecurity", val)}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select food security" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="secure">Food Secure</SelectItem>
                                <SelectItem value="at-risk">At Risk</SelectItem>
                                <SelectItem value="insecure">Food Insecure</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </CardContent>
            </Card>
        </div>
    )
}
