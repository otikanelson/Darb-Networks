import { useState, useCallback } from 'react';
import DarbLoader from '../components/DarbLoader';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ChevronRight, ChevronLeft, Eye, EyeOff,
  User, Mail, Phone, Building, MapPin, CreditCard, Lock, CheckCircle, XCircle
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useReducedMotion } from '../animations';
import AuthLayout from '../components/layout/AuthLayout';
import toast from 'react-hot-toast';

// Ã¢â€â‚¬Ã¢â€â‚¬ Validation helpers Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const NIGERIAN_FULL_RE = /^\+234[789][01]\d{8}$/;   // +234 7xx/8xx/9xx Ã¢â‚¬â€œ 13 chars total
const BVN_RE   = /^\d{11}$/;
const NIN_RE   = /^\d{11}$/;
const CAC_RE   = /^(RC|BN|IT)\d{5,7}$/i;            // RC123456 / BN12345 / IT12345

const passwordStrength = (pw) => {
  const checks = {
    length:    pw.length >= 8,
    uppercase: /[A-Z]/.test(pw),
    lowercase: /[a-z]/.test(pw),
    number:    /\d/.test(pw),
    special:   /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(pw),
  };
  const score = Object.values(checks).filter(Boolean).length;
  return { checks, score };
};

// Ã¢â€â‚¬Ã¢â€â‚¬ Field-level error component Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
const FieldError = ({ msg }) =>
  msg ? <p className="mt-1 text-xs text-red-500 flex items-center gap-1"><XCircle className="h-3 w-3" />{msg}</p> : null;

// Ã¢â€â‚¬Ã¢â€â‚¬ Password strength bar Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
const StrengthBar = ({ score }) => {
  const colors = ['bg-red-400', 'bg-orange-400', 'bg-yellow-400', 'bg-blue-400', 'bg-primary-500'];
  const labels = ['Very weak', 'Weak', 'Fair', 'Good', 'Strong'];
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className="mt-2">
      <div className="flex gap-1 mb-1">
        {[1, 2, 3, 4, 5].map(i => (
          <div
            key={i}
            className={`h-1.5 flex-1 rounded-full transition-colors ${i <= score ? colors[score - 1] : 'bg-gray-200'}`}
          />
        ))}
      </div>
      {score > 0 && (
        <motion.p
          className={`text-xs ${score < 3 ? 'text-red-500' : score < 5 ? 'text-yellow-600' : 'text-primary-600'}`}
          initial={prefersReducedMotion ? false : { opacity: 0, y: -5 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.3 }}
        >
          {labels[score - 1]}
        </motion.p>
      )}
    </div>
  );
};

// Ã¢â€â‚¬Ã¢â€â‚¬ Main component Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
const RegisterForm = () => {
  const navigate = useNavigate();
  const { register } = useAuth();
  const prefersReducedMotion = useReducedMotion();

  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [formData, setFormData] = useState(() => {
    const googleData = localStorage.getItem('googleSignupData');
    const defaultData = {
      userType: 'founder',
      fullName: '',
      email: '',
      phoneNumber: '+234',
      nin: '',
      bvn: '',
      cacNumber: '',
      accountNumber: '',
      bankName: '',
      companyName: '',
      address: '',
      password: '',
      confirmPassword: '',
      investorType: '',
      organizationName: '',
      linkedinUrl: '',
    };

    if (googleData) {
      try {
        const parsed = JSON.parse(googleData);
        localStorage.removeItem('googleSignupData');
        return {
          ...defaultData,
          fullName: parsed.fullName || '',
          email: parsed.email || '',
        };
      } catch (e) {
        console.error('Failed to parse Google signup data:', e);
      }
    }

    return defaultData;
  });

  // Ã¢â€â‚¬Ã¢â€â‚¬ Input change handler Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
  const handleInputChange = useCallback((e) => {
    const { name, value } = e.target;
    let processed = value;

    if (name === 'phoneNumber') {
      const digits = value.replace(/\D/g, '');
      if (digits.startsWith('234')) {
        processed = '+' + digits.slice(0, 13);
      } else if (digits.startsWith('0')) {
        processed = '+234' + digits.slice(1, 11);
      } else {
        processed = '+234' + digits.slice(0, 10);
      }
      if (!processed.startsWith('+234')) processed = '+234';
    }

    if (name === 'bvn' || name === 'nin') {
      processed = value.replace(/\D/g, '').slice(0, 11);
    }

    if (name === 'accountNumber') {
      processed = value.replace(/\D/g, '').slice(0, 10);
    }

    if (name === 'cacNumber') {
      processed = value.toUpperCase();
    }

    setFormData(prev => ({ ...prev, [name]: processed }));
    setFieldErrors(prev => ({ ...prev, [name]: '' }));
  }, []);

  // Ã¢â€â‚¬Ã¢â€â‚¬ Per-step validation Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
  const validateStep = (s) => {
    const errs = {};

    if (s === 1) {
      if (!formData.fullName.trim()) errs.fullName = 'Full name is required';
      if (!formData.email) {
        errs.email = 'Email is required';
      } else if (!EMAIL_RE.test(formData.email)) {
        errs.email = 'Enter a valid email address (e.g. name@domain.com)';
      }
      const phone = formData.phoneNumber;
      if (phone === '+234' || phone.length < 14) {
        errs.phoneNumber = 'Enter a valid Nigerian number (+234 followed by 10 digits)';
      } else if (!NIGERIAN_FULL_RE.test(phone)) {
        errs.phoneNumber = 'Number must start with 070, 080, 081, 090 or 091';
      }
    }

    if (s === 2) {
      if (formData.userType === 'founder' && !formData.companyName.trim())
        errs.companyName = 'Company name is required for founders';

      if (formData.userType === 'investor') {
        if (!formData.investorType) {
          errs.investorType = 'Investor type is required';
        }
        if (formData.investorType === 'organization' && !formData.organizationName.trim()) {
          errs.organizationName = 'Organization name is required when type is Organization';
        }
        if (!formData.linkedinUrl) {
          errs.linkedinUrl = 'LinkedIn profile URL is required for investors';
        } else if (!/^https:\/\/(www\.)?linkedin\.com\//.test(formData.linkedinUrl)) {
          errs.linkedinUrl = 'LinkedIn URL must start with https://linkedin.com or https://www.linkedin.com';
        }
      }

      if (!formData.bvn) {
        errs.bvn = 'BVN is required';
      } else if (!BVN_RE.test(formData.bvn)) {
        errs.bvn = 'BVN must be exactly 11 digits';
      }

      if (!formData.nin) {
        errs.nin = 'NIN is required';
      } else if (!NIN_RE.test(formData.nin)) {
        errs.nin = 'NIN must be exactly 11 digits';
      }

      if (formData.userType === 'founder' && formData.cacNumber && !CAC_RE.test(formData.cacNumber))
        errs.cacNumber = 'CAC format: RC123456, BN12345, or IT12345';

      if (!formData.address.trim()) {
        errs.address = 'Address is required';
      } else if (formData.address.trim().length < 8) {
        errs.address = 'Address must be at least 8 characters';
      }
    }

    if (s === 3) {
      if (!formData.bankName) errs.bankName = 'Select your bank';
      if (!formData.accountNumber || formData.accountNumber.length !== 10)
        errs.accountNumber = 'Account number must be exactly 10 digits';

      const { score } = passwordStrength(formData.password);
      if (!formData.password) {
        errs.password = 'Password is required';
      } else if (score < 4) {
        errs.password = 'Password is too weak Ã¢â‚¬â€ see requirements below';
      }
      if (!formData.confirmPassword) {
        errs.confirmPassword = 'Please confirm your password';
      } else if (formData.password !== formData.confirmPassword) {
        errs.confirmPassword = 'Passwords do not match';
      }
    }

    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const nextStep = () => { if (validateStep(step)) setStep(s => s + 1); };
  const prevStep = () => setStep(s => s - 1);

  // Ã¢â€â‚¬Ã¢â€â‚¬ Submit Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateStep(3)) return;
    setIsSubmitting(true);
    try {
      await register({ ...formData });
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.message || 'Registration failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const fieldIn = (delay) =>
    prefersReducedMotion
      ? {}
      : { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.4, delay } };

  // Ã¢â€â‚¬Ã¢â€â‚¬ Step 1: Account Details Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
  const renderStep1 = () => (
    <div className="space-y-5">
      <motion.div {...fieldIn(0)}>
        <h3 className="text-sm font-medium text-gray-700 mb-2">Account Type</h3>
        <div className="grid grid-cols-2 gap-4">
          {['founder', 'investor'].map(type => (
            <button key={type} type="button"
              className={`flex flex-col items-center justify-center py-5 px-4 rounded-lg border-2 transition-all ${
                formData.userType === type
                  ? 'border-primary-600 bg-primary-50 text-primary-700'
                  : 'border-gray-200 hover:bg-gray-50 text-gray-600'
              }`}
              onClick={() => handleInputChange({ target: { name: 'userType', value: type } })}
            >
              {type === 'founder' ? <Building className="h-8 w-8 mb-2" /> : <CreditCard className="h-8 w-8 mb-2" />}
              <span className="font-medium capitalize">{type}</span>
              <p className="text-xs mt-1 text-center">
                {type === 'founder' ? 'Create campaigns & raise funds' : 'Fund promising startups'}
              </p>
            </button>
          ))}
        </div>
      </motion.div>

      <motion.div {...fieldIn(0.06)}>
        <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
        <div className="relative">
          <User className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400 pointer-events-none" />
          <input type="text" name="fullName" value={formData.fullName} onChange={handleInputChange}
            className={`block w-full pl-10 pr-3 py-3 border rounded-lg shadow-sm focus:ring-primary-500 focus:border-primary-500 ${fieldErrors.fullName ? 'border-red-400' : 'border-gray-300'}`}
            placeholder="Enter your full name" />
        </div>
        <FieldError msg={fieldErrors.fullName} />
      </motion.div>

      <motion.div {...fieldIn(0.12)}>
        <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
        <div className="relative">
          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400 pointer-events-none" />
          <input type="email" name="email" value={formData.email} onChange={handleInputChange}
            className={`block w-full pl-10 pr-3 py-3 border rounded-lg shadow-sm focus:ring-primary-500 focus:border-primary-500 ${fieldErrors.email ? 'border-red-400' : 'border-gray-300'}`}
            placeholder="name@example.com" />
        </div>
        <FieldError msg={fieldErrors.email} />
      </motion.div>

      <motion.div {...fieldIn(0.18)}>
        <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
        <div className="relative">
          <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400 pointer-events-none" />
          <input type="tel" name="phoneNumber" value={formData.phoneNumber} onChange={handleInputChange}
            className={`block w-full pl-10 pr-3 py-3 border rounded-lg shadow-sm focus:ring-primary-500 focus:border-primary-500 font-mono ${fieldErrors.phoneNumber ? 'border-red-400' : 'border-gray-300'}`}
            placeholder="+2348012345678" maxLength={14} />
        </div>
        <p className="mt-1 text-xs text-gray-400">Nigerian format: +234 followed by 10 digits</p>
        <FieldError msg={fieldErrors.phoneNumber} />
      </motion.div>
    </div>
  );

  // Ã¢â€â‚¬Ã¢â€â‚¬ Step 2: Verification Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
  const renderStep2 = () => (
    <div className="space-y-5">
      {formData.userType === 'founder' && (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Company Name</label>
          <div className="relative">
            <Building className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400 pointer-events-none" />
            <input type="text" name="companyName" value={formData.companyName} onChange={handleInputChange}
              className={`block w-full pl-10 pr-3 py-3 border rounded-lg shadow-sm focus:ring-primary-500 focus:border-primary-500 ${fieldErrors.companyName ? 'border-red-400' : 'border-gray-300'}`}
              placeholder="Your registered company name" />
          </div>
          <FieldError msg={fieldErrors.companyName} />
        </div>
      )}
      {formData.userType === 'investor' && (
        <>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Investor Type <span className="text-red-500">*</span></label>
            <select name="investorType" value={formData.investorType} onChange={handleInputChange}
              className={`block w-full px-3 py-3 border rounded-lg shadow-sm focus:ring-primary-500 focus:border-primary-500 ${fieldErrors.investorType ? 'border-red-400' : 'border-gray-300'}`}>
              <option value="">Select investor type</option>
              <option value="individual">Individual</option>
              <option value="angel">Angel investor</option>
              <option value="organization">Organization</option>
            </select>
            <FieldError msg={fieldErrors.investorType} />
          </div>
          {formData.investorType === 'organization' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Organization Name <span className="text-red-500">*</span></label>
              <div className="relative">
                <Building className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400 pointer-events-none" />
                <input type="text" name="organizationName" value={formData.organizationName} onChange={handleInputChange}
                  className={`block w-full pl-10 pr-3 py-3 border rounded-lg shadow-sm focus:ring-primary-500 focus:border-primary-500 ${fieldErrors.organizationName ? 'border-red-400' : 'border-gray-300'}`}
                  placeholder="Your organization name" />
              </div>
              <FieldError msg={fieldErrors.organizationName} />
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">LinkedIn Profile URL <span className="text-red-500">*</span></label>
            <input type="url" name="linkedinUrl" value={formData.linkedinUrl} onChange={handleInputChange}
              className={`block w-full px-3 py-3 border rounded-lg shadow-sm focus:ring-primary-500 focus:border-primary-500 ${fieldErrors.linkedinUrl ? 'border-red-400' : 'border-gray-300'}`}
              placeholder="https://www.linkedin.com/in/yourprofile" />
            <p className="mt-1 text-xs text-gray-400">Helps founders trust who's investing</p>
            <FieldError msg={fieldErrors.linkedinUrl} />
          </div>
        </>
      )}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">BVN <span className="text-gray-400 font-normal">(Bank Verification Number)</span></label>
        <div className="relative">
          <CreditCard className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400 pointer-events-none" />
          <input type="text" name="bvn" value={formData.bvn} onChange={handleInputChange}
            inputMode="numeric" maxLength={11}
            className={`block w-full pl-10 pr-3 py-3 border rounded-lg shadow-sm focus:ring-primary-500 focus:border-primary-500 font-mono tracking-widest ${fieldErrors.bvn ? 'border-red-400' : 'border-gray-300'}`}
            placeholder="11-digit BVN" />
        </div>
        <p className="mt-1 text-xs text-gray-400">{formData.bvn.length}/11 digits</p>
        <FieldError msg={fieldErrors.bvn} />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">NIN <span className="text-gray-400 font-normal">(National Identification Number)</span></label>
        <div className="relative">
          <CreditCard className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400 pointer-events-none" />
          <input type="text" name="nin" value={formData.nin} onChange={handleInputChange}
            inputMode="numeric" maxLength={11}
            className={`block w-full pl-10 pr-3 py-3 border rounded-lg shadow-sm focus:ring-primary-500 focus:border-primary-500 font-mono tracking-widest ${fieldErrors.nin ? 'border-red-400' : 'border-gray-300'}`}
            placeholder="11-digit NIN" />
        </div>
        <p className="mt-1 text-xs text-gray-400">{formData.nin.length}/11 digits</p>
        <FieldError msg={fieldErrors.nin} />
      </div>
      {formData.userType === 'founder' && (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            CAC Number <span className="text-gray-400 font-normal">(optional)</span>
          </label>
          <div className="relative">
            <Building className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400 pointer-events-none" />
            <input type="text" name="cacNumber" value={formData.cacNumber} onChange={handleInputChange}
              className={`block w-full pl-10 pr-3 py-3 border rounded-lg shadow-sm focus:ring-primary-500 focus:border-primary-500 font-mono ${fieldErrors.cacNumber ? 'border-red-400' : 'border-gray-300'}`}
              placeholder="RC123456 / BN12345 / IT12345" maxLength={10} />
          </div>
          <p className="mt-1 text-xs text-gray-400">Format: RC, BN, or IT followed by 5Ã¢â‚¬â€œ7 digits</p>
          <FieldError msg={fieldErrors.cacNumber} />
        </div>
      )}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
        <div className="relative">
          <MapPin className="absolute left-3 top-3 h-5 w-5 text-gray-400 pointer-events-none" />
          <textarea name="address" value={formData.address} onChange={handleInputChange} rows={3}
            className={`block w-full pl-10 pr-3 py-3 border rounded-lg shadow-sm focus:ring-primary-500 focus:border-primary-500 resize-none ${fieldErrors.address ? 'border-red-400' : 'border-gray-300'}`}
            placeholder="Enter your full residential address" />
        </div>
        <p className="mt-1 text-xs text-gray-400">{formData.address.length} chars (min 8)</p>
        <FieldError msg={fieldErrors.address} />
      </div>
    </div>
  );

  // Ã¢â€â‚¬Ã¢â€â‚¬ Step 3: Security Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
  const renderStep3 = () => {
    const { checks, score } = passwordStrength(formData.password);
    return (
      <div className="space-y-5">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Bank Name</label>
          <select name="bankName" value={formData.bankName} onChange={handleInputChange}
            className={`block w-full pl-3 pr-10 py-3 border rounded-lg shadow-sm focus:ring-primary-500 focus:border-primary-500 ${fieldErrors.bankName ? 'border-red-400' : 'border-gray-300'}`}>
            <option value="">Select your bank</option>
            {['Access Bank', 'GT Bank', 'First Bank', 'Zenith Bank', 'UBA', 'Fidelity Bank', 'Sterling Bank', 'Polaris Bank', 'Wema Bank', 'Keystone Bank', 'Other'].map(b => (
              <option key={b} value={b.toLowerCase().replace(/\s/g, '')}>{b}</option>
            ))}
          </select>
          <FieldError msg={fieldErrors.bankName} />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Account Number</label>
          <div className="relative">
            <CreditCard className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400 pointer-events-none" />
            <input type="text" name="accountNumber" value={formData.accountNumber} onChange={handleInputChange}
              inputMode="numeric" maxLength={10}
              className={`block w-full pl-10 pr-3 py-3 border rounded-lg shadow-sm focus:ring-primary-500 focus:border-primary-500 font-mono tracking-widest ${fieldErrors.accountNumber ? 'border-red-400' : 'border-gray-300'}`}
              placeholder="10-digit account number" />
          </div>
          <p className="mt-1 text-xs text-gray-400">{formData.accountNumber.length}/10 digits</p>
          <FieldError msg={fieldErrors.accountNumber} />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400 pointer-events-none" />
            <input type={showPassword ? 'text' : 'password'} name="password" value={formData.password} onChange={handleInputChange}
              className={`block w-full pl-10 pr-10 py-3 border rounded-lg shadow-sm focus:ring-primary-500 focus:border-primary-500 ${fieldErrors.password ? 'border-red-400' : 'border-gray-300'}`}
              placeholder="Create a strong password" />
            <button type="button" onClick={() => setShowPassword(v => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              aria-label={showPassword ? 'Hide password' : 'Show password'}>
              {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
            </button>
          </div>
          {formData.password && <StrengthBar score={score} />}
          <ul className="mt-2 space-y-1">
            {[
              { key: 'length',    label: 'At least 8 characters' },
              { key: 'uppercase', label: 'One uppercase letter' },
              { key: 'lowercase', label: 'One lowercase letter' },
              { key: 'number',    label: 'One number' },
              { key: 'special',   label: 'One special character (!@#$Ã¢â‚¬Â¦)' },
            ].map(({ key, label }) => (
              <li key={key} className={`flex items-center gap-1.5 text-xs ${checks[key] ? 'text-primary-600' : 'text-gray-400'}`}>
                {checks[key] ? <CheckCircle className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
                {label}
              </li>
            ))}
          </ul>
          <FieldError msg={fieldErrors.password} />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Confirm Password</label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400 pointer-events-none" />
            <input type={showConfirmPassword ? 'text' : 'password'} name="confirmPassword" value={formData.confirmPassword} onChange={handleInputChange}
              className={`block w-full pl-10 pr-10 py-3 border rounded-lg shadow-sm focus:ring-primary-500 focus:border-primary-500 ${fieldErrors.confirmPassword ? 'border-red-400' : 'border-gray-300'}`}
              placeholder="Repeat your password" />
            <button type="button" onClick={() => setShowConfirmPassword(v => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}>
              {showConfirmPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
            </button>
          </div>
          {formData.confirmPassword && formData.password === formData.confirmPassword && (
            <p className="mt-1 text-xs text-primary-600 flex items-center gap-1"><CheckCircle className="h-3 w-3" />Passwords match</p>
          )}
          <FieldError msg={fieldErrors.confirmPassword} />
        </div>
      </div>
    );
  };

  const STEP_LABELS = ['Account Details', 'Verification', 'Security'];

  // Ã¢â€â‚¬Ã¢â€â‚¬ Render Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
  return (
    <AuthLayout
      heading="Join Darb"
      subheading="Create an account as a founder to raise, or as an investor to back startups you believe in."
      activeStep={step}
      chipLabel="done"
      journey={[
        { label: 'Account', title: 'Tell us who you are', body: 'Pick founder or investor, then your name, email and phone.' },
        { label: 'Verify', title: 'Verification details', body: 'Identity and company details so the other side can trust you.' },
        { label: 'Secure', title: 'Lock it down', body: 'Payout account and a strong password, and you are in.' },
      ]}
    >
      <div className="text-center mb-8">
        <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">Create your account</h2>
        <p className="mt-2 text-gray-600">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-primary-600 hover:text-primary-500">Sign in</Link>
        </p>
      </div>

      {/* Progress */}
      <div className="mb-8">
        <div className="relative">
          <div className="absolute left-0 top-5 w-full h-1 bg-gray-200 rounded">
            <div className="h-1 bg-primary-500 rounded transition-all duration-300" style={{ width: `${((step - 1) / 2) * 100}%` }} />
          </div>
          <div className="relative flex justify-between">
            {[1, 2, 3].map(n => (
              <div key={n} className={`w-10 h-10 flex items-center justify-center border-2 transition-all duration-300 ${
                step >= n ? 'bg-primary-500 text-white border-primary-500' : 'bg-white border-gray-300 text-gray-500'
              }`}>{n}</div>
            ))}
          </div>
        </div>
        <div className="flex justify-between mt-2 text-xs text-gray-500">
          {STEP_LABELS.map((label, i) => (
            <span key={label} className={step === i + 1 ? 'font-semibold text-gray-900' : ''}>{label}</span>
          ))}
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        {step === 1 && renderStep1()}
        {step === 2 && renderStep2()}
        {step === 3 && renderStep3()}

        <div className="mt-8 flex justify-between">
          {step > 1 && (
            <button type="button" onClick={prevStep}
              className="flex items-center px-6 py-3 border border-gray-300 rounded-lg text-gray-700 bg-white hover:bg-gray-50 transition-all">
              <ChevronLeft className="h-4 w-4 mr-2" /> Previous
            </button>
          )}
          {step < 3 ? (
            <button type="button" onClick={nextStep}
              className={`${step > 1 ? '' : 'ml-auto'} flex items-center px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-all`}>
              Next <ChevronRight className="h-4 w-4 ml-2" />
            </button>
          ) : (
            <button type="submit" disabled={isSubmitting}
              className="flex items-center px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all">
              {isSubmitting ? (
                <>
                  <DarbLoader size={16} variant="spinner" />
                  Creating Account...
                </>
              ) : (
                <>Complete Registration <ChevronRight className="h-4 w-4 ml-2" /></>
              )}
            </button>
          )}
        </div>
      </form>

      <p className="mt-6 text-center text-xs text-gray-500">
        By creating an account, you agree to our{' '}
        <Link to="/privacy-terms" className="text-primary-600 hover:text-primary-500">Terms of Service</Link>{' '}
        and{' '}
        <Link to="/privacy-terms" className="text-primary-600 hover:text-primary-500">Privacy Policy</Link>
      </p>
    </AuthLayout>
  );
};

export default RegisterForm;