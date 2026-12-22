import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'

export default function PasswordInput({
  className = '',
  inputClassName = '',
  leftIcon: LeftIcon,
  ...props
}) {
  const [show, setShow] = useState(false)

  return (
    <div className={`relative ${className}`}>
      {LeftIcon && (
        <LeftIcon className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
      )}
      <input
        {...props}
        type={show ? 'text' : 'password'}
        className={`input-velvet pr-11 ${LeftIcon ? 'pl-11' : ''} ${inputClassName}`}
      />
      <button
        type="button"
        onClick={() => setShow((current) => !current)}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-velvet-charcoal"
        aria-label={show ? 'Hide password' : 'Show password'}
      >
        {show ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
      </button>
    </div>
  )
}
