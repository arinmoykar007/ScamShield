import { Link } from 'react-router-dom';
import { useState } from 'react';
import { z } from 'zod';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { TextField, TextArea, Select, Radio } from '../../components/ui/forms';
import { Button } from '../../components/ui/buttons';
import { Icon } from '../../components/shared/brand/Icon';
import { quiz, support } from './content';

export function Questions({ items, open = false }: { items: string[][]; open?: boolean }) {
  return (
    <div className="questions">
      {items.map(([q, a]) => (
        <details key={q} open={open}>
          <summary>
            {q}
            <Icon name="ChevronDown" />
          </summary>
          <p>{a}</p>
        </details>
      ))}
    </div>
  );
}
export function Quiz() {
  const [choice, choose] = useState(-1);
  return (
    <fieldset className="public-card quiz">
      <legend className="sr-only">{quiz[1]}</legend>
      <small>{quiz[0]}</small>
      <h3>{quiz[1]}</h3>
      {quiz.slice(2, 5).map((label, i) => (
        <Radio
          key={label}
          name="quiz"
          label={label}
          checked={choice === i}
          onChange={() => choose(i)}
        />
      ))}
      <div role="status">
        {choice >= 0 && (
          <div className="answer">
            <small>
              {choice === 1 ? 'Correct' : 'Try again'} · {quiz[5]}
            </small>
            <h3>{quiz[6]}</h3>
            <p>{quiz[7]}</p>
          </div>
        )}
      </div>
    </fieldset>
  );
}
const required = z.string().trim().min(1, 'This field is required.');
const schema = z.object({
  name: required,
  email: z.email('Enter a valid email address.'),
  topic: required,
  subject: required,
  message: required,
});
const topics = ['Product support', 'Feedback', 'Accessibility', 'Other'].map((label) => ({
  value: label,
  label,
}));
export function Contact() {
  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { topic: '' },
  });
  const [done, setDone] = useState(false);
  if (import.meta.env.MODE === 'live')
    return (
      <div className="public-card">
        <h3>Help & support</h3>
        <p>Public email delivery is unavailable. Sign in to submit a private support ticket.</p>
        <Link className="site-link" to="/settings/support">
          Open member support
        </Link>
      </div>
    );
  return (
    <div className="contact-grid">
      <form
        className="public-card"
        noValidate
        onChange={() => setDone(false)}
        onSubmit={handleSubmit(() => {
          reset();
          setDone(true);
        })}
      >
        <h3>Contact form</h3>
        <p>All fields marked * are required.</p>
        {Object.keys(errors).length > 0 && <p role="alert">Check the highlighted fields.</p>}
        <TextField
          {...register('name')}
          required
          label="Full name"
          placeholder="Enter your name"
          error={errors.name?.message}
        />
        <TextField
          {...register('email')}
          required
          label="Email address"
          type="email"
          placeholder="you@example.com"
          error={errors.email?.message}
        />
        <Controller
          name="topic"
          control={control}
          render={({ field }) => (
            <Select
              {...field}
              label="Topic"
              options={topics}
              required
              placeholder="Select a topic"
              error={errors.topic?.message}
            />
          )}
        />
        <TextField
          {...register('subject')}
          required
          label="Subject"
          placeholder="Briefly describe your question"
          error={errors.subject?.message}
        />
        <TextArea
          {...register('message')}
          required
          label="Message"
          placeholder="Tell us how we can help."
          error={errors.message?.message}
        />
        <p>Do not include passwords, OTPs, account numbers or private documents.</p>
        <Button type="submit">Send message</Button>
        <p role="status">
          {done
            ? 'Simulated submission complete. No message was sent.'
            : 'Prototype only — messages are not sent in this design.'}
        </p>
      </form>
      <aside>
        {support.map(([tag, title, body]) => (
          <article className="public-card" key={tag}>
            <small>{tag}</small>
            <h3>{title}</h3>
            <p>{body}</p>
          </article>
        ))}
      </aside>
    </div>
  );
}
