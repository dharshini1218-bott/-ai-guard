import React, { useState } from 'react';
import { X, UserPlus, Eye, EyeOff, AlertCircle, CheckCircle } from 'lucide-react';
import type { AddPatientData } from '../../types';
import { useApp } from '../../context/AppContext';

interface AddPatientModalProps {
    onClose: () => void;
}

export default function AddPatientModal({ onClose }: AddPatientModalProps) {
    const { addPatient } = useApp();
    const [form, setForm] = useState<AddPatientData & { confirmPassword: string }>({
        name: '',
        email: '',
        password: '',
        confirmPassword: '',
        age: undefined,
        dateOfBirth: '',
        sugarLevel: '',
        bloodPressure: '',
        weight: '',
        height: '',
        doctorNotes: '',
        // Feature 2 – Emergency contact
        emergencyContact: { name: '', phone: '', relation: '' },
    });
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value, type } = e.target;
        // Handle nested emergencyContact fields
        if (name.startsWith('ec_')) {
            const field = name.replace('ec_', '') as 'name' | 'phone' | 'relation';
            setForm((prev) => ({
                ...prev,
                emergencyContact: { ...prev.emergencyContact, [field]: value } as { name: string; phone: string; relation: string },
            }));
        } else {
            setForm((prev) => ({
                ...prev,
                [name]: type === 'number' ? (value === '' ? undefined : Number(value)) : value,
            }));
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        if (form.password !== form.confirmPassword) {
            setError('Passwords do not match');
            return;
        }
        if (form.password.length < 6) {
            setError('Password must be at least 6 characters');
            return;
        }

        setLoading(true);
        try {
            const { confirmPassword: _c, ...patientData } = form;
            const newPatient = await addPatient(patientData);
            setSuccess(`Patient "${newPatient.name}" added successfully! They can now log in with ${newPatient.email}.`);
            setTimeout(() => onClose(), 2000);
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : 'Failed to add patient');
        } finally {
            setLoading(false);
        }
    };

    const inputClass = 'w-full px-4 py-2.5 rounded-xl bg-slate-800/50 border border-slate-600/50 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition-all text-sm';
    const labelClass = 'block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5';

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
            <div className="w-full max-w-2xl bg-slate-900 border border-slate-700/50 rounded-2xl shadow-2xl max-h-[92vh] overflow-y-auto">
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-slate-700/50 sticky top-0 bg-slate-900 z-10">
                    <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-emerald-500/20 flex items-center justify-center">
                            <UserPlus className="w-5 h-5 text-emerald-400" />
                        </div>
                        <div>
                            <h2 className="text-white font-bold">Add New Patient</h2>
                            <p className="text-slate-400 text-xs">Create patient account and medical profile</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700/50 transition-all">
                        <X className="w-4 h-4" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-6">
                    {error && (
                        <div className="flex items-center gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
                            <AlertCircle className="w-4 h-4 flex-shrink-0" />
                            {error}
                        </div>
                    )}
                    {success && (
                        <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-sm">
                            <CheckCircle className="w-4 h-4 flex-shrink-0" />
                            {success}
                        </div>
                    )}

                    {/* Section: Account Info */}
                    <div>
                        <h3 className="text-white font-semibold text-sm mb-4 flex items-center gap-2">
                            <span className="w-5 h-5 rounded-full bg-blue-500/20 text-blue-400 text-[10px] flex items-center justify-center font-bold">1</span>
                            Account Information
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className={labelClass}>Full Name *</label>
                                <input name="name" type="text" value={form.name} onChange={handleChange} required
                                    placeholder="e.g., John Smith" className={inputClass} />
                            </div>
                            <div>
                                <label className={labelClass}>Email Address *</label>
                                <input name="email" type="email" value={form.email} onChange={handleChange} required
                                    placeholder="patient@email.com" className={inputClass} />
                            </div>
                            <div>
                                <label className={labelClass}>Password *</label>
                                <div className="relative">
                                    <input name="password" type={showPassword ? 'text' : 'password'} value={form.password} onChange={handleChange} required
                                        placeholder="Min 6 characters" className={`${inputClass} pr-10`} />
                                    <button type="button" onClick={() => setShowPassword(!showPassword)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 transition-colors">
                                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                    </button>
                                </div>
                            </div>
                            <div>
                                <label className={labelClass}>Confirm Password *</label>
                                <input name="confirmPassword" type={showPassword ? 'text' : 'password'} value={form.confirmPassword} onChange={handleChange} required
                                    placeholder="Re-enter password" className={inputClass} />
                            </div>
                        </div>
                    </div>

                    {/* Divider */}
                    <div className="border-t border-slate-700/50" />

                    {/* Section: Personal Info */}
                    <div>
                        <h3 className="text-white font-semibold text-sm mb-4 flex items-center gap-2">
                            <span className="w-5 h-5 rounded-full bg-purple-500/20 text-purple-400 text-[10px] flex items-center justify-center font-bold">2</span>
                            Personal Information
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className={labelClass}>Age *</label>
                                <input name="age" type="number" min={1} max={120} value={form.age ?? ''} onChange={handleChange} required
                                    placeholder="e.g., 45" className={inputClass} />
                            </div>
                            <div>
                                <label className={labelClass}>Date of Birth *</label>
                                <input name="dateOfBirth" type="date" value={form.dateOfBirth} onChange={handleChange} required
                                    className={inputClass} />
                            </div>
                        </div>
                    </div>

                    {/* Divider */}
                    <div className="border-t border-slate-700/50" />

                    {/* Section: Medical Info */}
                    <div>
                        <h3 className="text-white font-semibold text-sm mb-4 flex items-center gap-2">
                            <span className="w-5 h-5 rounded-full bg-red-500/20 text-red-400 text-[10px] flex items-center justify-center font-bold">3</span>
                            Medical Information
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className={labelClass}>Sugar Level *</label>
                                <input name="sugarLevel" type="text" value={form.sugarLevel} onChange={handleChange} required
                                    placeholder="e.g., 110 mg/dL" className={inputClass} />
                            </div>
                            <div>
                                <label className={labelClass}>Blood Pressure *</label>
                                <input name="bloodPressure" type="text" value={form.bloodPressure} onChange={handleChange} required
                                    placeholder="e.g., 120/80 mmHg" className={inputClass} />
                            </div>
                            <div>
                                <label className={labelClass}>Weight <span className="text-slate-600 normal-case font-normal">(optional)</span></label>
                                <input name="weight" type="text" value={form.weight} onChange={handleChange}
                                    placeholder="e.g., 72 kg" className={inputClass} />
                            </div>
                            <div>
                                <label className={labelClass}>Height <span className="text-slate-600 normal-case font-normal">(optional)</span></label>
                                <input name="height" type="text" value={form.height} onChange={handleChange}
                                    placeholder="e.g., 170 cm" className={inputClass} />
                            </div>
                        </div>
                    </div>

                    {/* Divider */}
                    <div className="border-t border-slate-700/50" />

                    {/* Section: Doctor Notes */}
                    <div>
                        <h3 className="text-white font-semibold text-sm mb-4 flex items-center gap-2">
                            <span className="w-5 h-5 rounded-full bg-yellow-500/20 text-yellow-400 text-[10px] flex items-center justify-center font-bold">4</span>
                            Doctor Notes
                        </h3>
                        <textarea name="doctorNotes" value={form.doctorNotes} onChange={handleChange} rows={3}
                            placeholder="Clinical notes, special instructions, observations..."
                            className={`${inputClass} resize-none`} />
                    </div>

                    {/* Divider */}
                    <div className="border-t border-slate-700/50" />

                    {/* Section: Emergency Contact (Feature 2) */}
                    <div>
                        <h3 className="text-white font-semibold text-sm mb-4 flex items-center gap-2">
                            <span className="w-5 h-5 rounded-full bg-red-500/20 text-red-400 text-[10px] flex items-center justify-center font-bold">5</span>
                            Emergency Contact
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                                <label className={labelClass}>Contact Name</label>
                                <input name="ec_name" type="text"
                                    value={form.emergencyContact?.name || ''}
                                    onChange={handleChange}
                                    placeholder="e.g., Mary Wilson"
                                    className={inputClass} />
                            </div>
                            <div>
                                <label className={labelClass}>Phone Number</label>
                                <input name="ec_phone" type="tel"
                                    value={form.emergencyContact?.phone || ''}
                                    onChange={handleChange}
                                    placeholder="e.g., +1-555-0201"
                                    className={inputClass} />
                            </div>
                            <div>
                                <label className={labelClass}>Relation</label>
                                <input name="ec_relation" type="text"
                                    value={form.emergencyContact?.relation || ''}
                                    onChange={handleChange}
                                    placeholder="e.g., Spouse / Parent"
                                    className={inputClass} />
                            </div>
                        </div>
                    </div>

                    {/* Submit */}
                    <div className="flex gap-3 pt-2">
                        <button type="button" onClick={onClose}
                            className="flex-1 py-3 rounded-xl border border-slate-600/50 text-slate-400 font-medium hover:bg-slate-800/50 transition-all text-sm">
                            Cancel
                        </button>
                        <button type="submit" disabled={loading}
                            className="flex-1 py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-semibold shadow-lg shadow-emerald-500/20 hover:from-emerald-500 hover:to-teal-500 transition-all disabled:opacity-60 flex items-center justify-center gap-2 text-sm">
                            {loading ? 'Adding Patient...' : <><UserPlus className="w-4 h-4" /> Add Patient</>}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
