import { FormEvent, useState } from 'react';
import { ArrowLeft, Eye, EyeOff, KeyRound, Lock, Mail, Scale, User as UserIcon, UserPlus } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';

type AuthMode = 'login' | 'forgot' | 'signup';

export function SignInPage() {
  const { signIn, signUp, requestPasswordReset } = useAuth();
  const [mode, setMode] = useState<AuthMode>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const isSignup = mode === 'signup';
  const isForgot = mode === 'forgot';

  const changeMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setPassword('');
    setConfirmation('');
    setSuccessMessage(null);
    setError(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!username.trim() || (!isForgot && !password)) {
      setError(isForgot ? 'Informe seu usuário ou email' : isSignup ? 'Informe email e senha' : 'Informe usuário e senha');
      return;
    }
    if (isSignup && password.length < 8) {
      setError('A senha precisa ter pelo menos 8 caracteres.');
      return;
    }
    if (isSignup && password !== confirmation) {
      setError('As senhas não coincidem.');
      return;
    }

    setError(null);
    setSuccessMessage(null);
    setLoading(true);

    if (isForgot) {
      const { error: resetError } = await requestPasswordReset(username.trim());
      setLoading(false);
      if (resetError) {
        setError('Não foi possível enviar o email. Confira o usuário ou email informado.');
      } else {
        setSuccessMessage('Se existe uma conta para esse usuário, você receberá um link para criar uma nova senha.');
      }
      return;
    }

    if (isSignup) {
      const { error: signUpError, needsEmailConfirmation } = await signUp(username.trim(), password);
      setLoading(false);
      if (signUpError) {
        setError(signUpError.toLowerCase().includes('already registered') ? 'Este email já está cadastrado.' : 'Não foi possível criar a conta. Confira os dados e tente novamente.');
      } else if (needsEmailConfirmation) {
        setSuccessMessage('Conta criada. Confira seu email para confirmar o cadastro antes de entrar.');
      }
      return;
    }

    const { error: signInError } = await signIn(username.trim(), password);
    setLoading(false);
    if (signInError) setError('Usuário ou senha incorretos');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-ink-950 px-4 relative overflow-hidden">
      <div className="absolute inset-0 opacity-30">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-gold-600/20 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-ink-700/30 rounded-full blur-3xl" />
      </div>

      <div className="relative w-full max-w-sm animate-slide-up">
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-gold-400 to-gold-600 flex items-center justify-center shadow-2xl shadow-gold-900/30 mb-4">
            <Scale size={32} className="text-ink-950" />
          </div>
          <h1 className="font-serif text-2xl font-bold text-white">Agenda Jurídica</h1>
          <p className="text-sm text-ink-400 mt-1">
            {isForgot ? 'Recupere o acesso à sua agenda' : isSignup ? 'Crie sua conta para começar' : 'Entre para acessar sua agenda'}
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-2xl shadow-ink-950/50 p-7">
          {successMessage ? (
            <div className="text-center animate-scale-in">
              <div className="mx-auto w-12 h-12 rounded-2xl bg-emerald-50 flex items-center justify-center mb-4">
                <Mail size={22} className="text-emerald-600" />
              </div>
              <h2 className="font-serif text-xl font-semibold text-ink-900">{isSignup ? 'Cadastro realizado' : 'Email enviado'}</h2>
              <p className="text-sm leading-6 text-ink-500 mt-2">{successMessage}</p>
              <button
                type="button"
                onClick={() => changeMode('login')}
                className="w-full mt-6 rounded-xl bg-gradient-to-br from-gold-400 to-gold-600 px-4 py-3 text-sm font-semibold text-ink-950 hover:brightness-110 transition-all"
              >
                Voltar para o login
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-ink-700 mb-1.5">
                  {isSignup ? 'Email' : isForgot ? 'Usuário ou email' : 'Usuário'}
                </label>
                <div className="relative">
                  {isSignup || isForgot ? (
                    <Mail size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400" />
                  ) : (
                    <UserIcon size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400" />
                  )}
                  <input
                    type={isSignup ? 'email' : 'text'}
                    value={username}
                    onChange={(event) => setUsername(event.target.value)}
                    className="w-full rounded-xl border border-ink-200 bg-white pl-11 pr-4 py-3 text-sm text-ink-900 placeholder-ink-400 focus:border-gold-400 focus:ring-2 focus:ring-gold-100 focus:outline-none transition-all"
                    placeholder={isSignup ? 'seu@email.com' : isForgot ? 'anna@agenda.com' : 'Usuário'}
                    autoComplete={isSignup || isForgot ? 'email' : 'username'}
                    autoFocus
                  />
                </div>
              </div>

              {!isForgot && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-ink-700 mb-1.5">Senha</label>
                    <div className="relative">
                      <Lock size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        className="w-full rounded-xl border border-ink-200 bg-white pl-11 pr-11 py-3 text-sm text-ink-900 placeholder-ink-400 focus:border-gold-400 focus:ring-2 focus:ring-gold-100 focus:outline-none transition-all"
                        placeholder={isSignup ? 'Pelo menos 8 caracteres' : 'Senha'}
                        autoComplete={isSignup ? 'new-password' : 'current-password'}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-600 transition-colors"
                        aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                      >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>

                  {isSignup && (
                    <div>
                      <label className="block text-sm font-medium text-ink-700 mb-1.5">Confirmar senha</label>
                      <div className="relative">
                        <Lock size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400" />
                        <input
                          type={showConfirmation ? 'text' : 'password'}
                          value={confirmation}
                          onChange={(event) => setConfirmation(event.target.value)}
                          className="w-full rounded-xl border border-ink-200 bg-white pl-11 pr-11 py-3 text-sm text-ink-900 placeholder-ink-400 focus:border-gold-400 focus:ring-2 focus:ring-gold-100 focus:outline-none transition-all"
                          placeholder="Digite a senha novamente"
                          autoComplete="new-password"
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmation(!showConfirmation)}
                          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-600 transition-colors"
                          aria-label={showConfirmation ? 'Ocultar confirmação' : 'Mostrar confirmação'}
                        >
                          {showConfirmation ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}

              {error && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700 animate-scale-in">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-gradient-to-br from-gold-400 to-gold-600 px-4 py-3 text-sm font-semibold text-ink-950 hover:brightness-110 disabled:opacity-50 transition-all shadow-lg shadow-gold-900/30"
              >
                {loading ? 'Aguarde...' : isForgot ? 'Enviar link de redefinição' : isSignup ? 'Criar nova conta' : 'Entrar'}
              </button>

              {isForgot ? (
                <button
                  type="button"
                  onClick={() => changeMode('login')}
                  className="w-full flex items-center justify-center gap-2 text-sm font-medium text-ink-500 hover:text-ink-800 transition-colors"
                >
                  <ArrowLeft size={15} />
                  Voltar para o login
                </button>
              ) : isSignup ? (
                <button
                  type="button"
                  onClick={() => changeMode('login')}
                  className="w-full flex items-center justify-center gap-2 text-sm font-medium text-ink-500 hover:text-ink-800 transition-colors"
                >
                  <ArrowLeft size={15} />
                  Já tenho uma conta
                </button>
              ) : (
                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={() => changeMode('forgot')}
                    className="w-full flex items-center justify-center gap-2 text-sm font-medium text-ink-500 hover:text-gold-700 transition-colors"
                  >
                    <KeyRound size={15} />
                    Esqueci minha senha
                  </button>
                  <div className="flex items-center gap-3 text-xs text-ink-300">
                    <div className="h-px flex-1 bg-ink-100" />
                    <span>ou</span>
                    <div className="h-px flex-1 bg-ink-100" />
                  </div>
                  <button
                    type="button"
                    onClick={() => changeMode('signup')}
                    className="w-full flex items-center justify-center gap-2 rounded-xl border border-gold-300 px-4 py-3 text-sm font-semibold text-gold-800 hover:bg-gold-50 transition-colors"
                  >
                    <UserPlus size={16} />
                    Criar nova conta
                  </button>
                </div>
              )}
            </form>
          )}
        </div>

        <p className="text-center text-xs text-ink-500 mt-6">Desenvolvido por // F3LIPY //</p>
      </div>
    </div>
  );
}
