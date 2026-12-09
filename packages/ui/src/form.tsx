'use client';

import {
  createContext,
  use,
  useId,
  useMemo,
  useState,
  useTransition,
  type ComponentProps,
  type ReactNode,
} from 'react';
import {
  FormProvider,
  useController,
  useFormContext,
  useFormState,
  type FieldPath,
  type FieldValues,
  type UseFormReturn,
} from 'react-hook-form';
import { cn } from './cn';
import { DateInput } from './date-input';
import { useToast } from './toast';

type FormActionResult<TData> =
  | { ok: true; data: TData; warnings?: Array<{ code: string; message: string }> }
  | { ok: false; message: string; fieldErrors?: Record<string, string> };

type FormContextValue = {
  state: { isPending: boolean; formError: string | null };
  actions: { submit: () => void };
  meta: { formId: string };
};

const FormContext = createContext<FormContextValue | null>(null);

function useFormShell(): FormContextValue {
  const value = use(FormContext);
  if (!value) throw new Error('Component nay phai nam trong Form.Root.');
  return value;
}

type RootProps<TValues extends FieldValues, TData> = {
  form: UseFormReturn<TValues>;
  action: (values: TValues) => Promise<FormActionResult<TData>>;
  /** Câu báo khi lưu xong; truyền hàm khi câu báo tuỳ kết quả máy chủ trả về. */
  successMessage: string | ((data: TData) => string);
  onSuccess?: (data: TData) => void;
  children: ReactNode;
  /**
   * Phần đặt sau thẻ form nhưng vẫn dùng chung trạng thái form, ví dụ nút Lưu ở cuối trang khi giữa là
   * các khung có nút riêng, đặt trong form sẽ bị coi là nút gửi.
   */
  after?: ReactNode;
};

function Root<TValues extends FieldValues, TData>({
  form,
  action,
  successMessage,
  onSuccess,
  children,
  after,
}: RootProps<TValues, TData>) {
  const { actions: toast } = useToast();
  const [isPending, startTransition] = useTransition();
  const [formError, setFormError] = useState<string | null>(null);
  const formId = useId();

  const submit = form.handleSubmit((values) => {
    setFormError(null);
    startTransition(async () => {
      const result = await action(values);
      if (result.ok) {
        form.reset(values);
        toast.show({
          tone: 'success',
          message:
            typeof successMessage === 'function' ? successMessage(result.data) : successMessage,
        });
        result.warnings?.forEach(({ message }) => toast.show({ tone: 'warning', message }));
        onSuccess?.(result.data);
        return;
      }

      const fieldErrors = Object.entries(result.fieldErrors ?? {});
      for (const [name, message] of fieldErrors) {
        form.setError(name as FieldPath<TValues>, { type: 'server', message });
      }
      if (fieldErrors.length === 0) setFormError(result.message);
    });
  });

  const value = useMemo<FormContextValue>(
    () => ({
      state: { isPending, formError },
      actions: { submit: () => void submit() },
      meta: { formId },
    }),
    [isPending, formError, submit, formId],
  );

  return (
    <FormContext value={value}>
      <FormProvider {...form}>
        <form
          id={formId}
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            value.actions.submit();
          }}
        >
          {children}
        </form>
        {after}
      </FormProvider>
    </FormContext>
  );
}

type FieldContextValue = {
  name: string;
  inputId: string;
  messageId: string;
  hasError: boolean;
};

const FieldContext = createContext<FieldContextValue | null>(null);

function useFieldError(name: string) {
  const { control, getFieldState } = useFormContext();
  const formState = useFormState({ control, name });
  return getFieldState(name, formState).error?.message;
}

function FieldMessage({ id, error, hint }: { id: string; error?: string; hint?: string }) {
  if (error) {
    return (
      <p id={id} className="mt-1 text-sm text-danger">
        {error}
      </p>
    );
  }
  return hint ? (
    <p id={id} className="mt-1 text-sm text-text-muted">
      {hint}
    </p>
  ) : null;
}

type FieldProps = {
  name: string;
  label: string;
  hint?: string;
  children: ReactNode;
};

function Field({ name, label, hint, children }: FieldProps) {
  const inputId = useId();
  const messageId = useId();
  const error = useFieldError(name);
  const value = useMemo(
    () => ({ name, inputId, messageId, hasError: Boolean(error) }),
    [name, inputId, messageId, error],
  );

  return (
    <FieldContext value={value}>
      <div className="mt-3.5 first:mt-0">
        <label htmlFor={inputId} className="mb-1 block text-sm font-bold">
          {label}
        </label>
        {children}
        <FieldMessage id={messageId} error={error} hint={hint} />
      </div>
    </FieldContext>
  );
}

function Input({ className, ...props }: ComponentProps<'input'>) {
  const field = use(FieldContext);
  if (!field) throw new Error('Form.Input phai nam trong Form.Field.');
  const { register } = useFormContext();

  return (
    <input
      {...props}
      {...register(field.name)}
      id={field.inputId}
      aria-invalid={field.hasError}
      aria-describedby={field.messageId}
      className={cn(
        'h-9.5 w-full rounded-md border bg-surface px-2.5',
        field.hasError ? 'border-danger' : 'border-input',
        className,
      )}
    />
  );
}

function Textarea({ className, ...props }: ComponentProps<'textarea'>) {
  const field = use(FieldContext);
  if (!field) throw new Error('Form.Textarea phai nam trong Form.Field.');
  const { register } = useFormContext();

  return (
    <textarea
      {...props}
      {...register(field.name)}
      id={field.inputId}
      aria-invalid={field.hasError}
      aria-describedby={field.messageId}
      className={cn(
        'min-h-28 w-full rounded-md border bg-surface px-2.5 py-2',
        field.hasError ? 'border-danger' : 'border-input',
        className,
      )}
    />
  );
}

function DateField() {
  const field = use(FieldContext);
  if (!field) throw new Error('Form.DateInput phai nam trong Form.Field.');
  const { field: controller } = useController({ name: field.name });

  return (
    <DateInput
      ref={controller.ref}
      id={field.inputId}
      aria-invalid={field.hasError}
      aria-describedby={field.messageId}
      className="w-full"
      inputClassName={cn(
        'h-9.5 rounded-md border bg-surface px-2.5',
        field.hasError ? 'border-danger' : 'border-input',
      )}
      value={controller.value as string}
      onValueChange={controller.onChange}
      onBlur={controller.onBlur}
    />
  );
}

type SelectProps = {
  options: ReadonlyArray<{ value: string; label: string }>;
  emptyLabel: string;
};

function Select({ options, emptyLabel }: SelectProps) {
  const field = use(FieldContext);
  if (!field) throw new Error('Form.Select phai nam trong Form.Field.');
  const { register } = useFormContext();

  return (
    <select
      {...register(field.name, { setValueAs: (value) => (value === '' ? null : value) })}
      id={field.inputId}
      aria-invalid={field.hasError}
      aria-describedby={field.messageId}
      className={cn(
        'h-9.5 w-full rounded-md border bg-surface px-2',
        field.hasError ? 'border-danger' : 'border-input',
      )}
    >
      <option value="">{emptyLabel}</option>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}

// Truong bat buoc co san gia tri mac dinh nen khong co dong trong.
function ChoiceSelect({ options }: Pick<SelectProps, 'options'>) {
  const field = use(FieldContext);
  if (!field) throw new Error('Form.ChoiceSelect phai nam trong Form.Field.');
  const { register } = useFormContext();

  return (
    <select
      {...register(field.name)}
      id={field.inputId}
      aria-invalid={field.hasError}
      aria-describedby={field.messageId}
      className={cn(
        'h-9.5 w-full rounded-md border bg-surface px-2',
        field.hasError ? 'border-danger' : 'border-input',
      )}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}

function CheckboxField({ name, label, hint }: Omit<FieldProps, 'children'>) {
  const inputId = useId();
  const messageId = useId();
  const error = useFieldError(name);
  const { register } = useFormContext();

  return (
    <div className="mt-3.5 first:mt-0">
      <label htmlFor={inputId} className="flex cursor-pointer items-center gap-2">
        <input
          {...register(name)}
          id={inputId}
          type="checkbox"
          className="size-4 accent-brand"
          aria-invalid={Boolean(error)}
          aria-describedby={messageId}
        />
        {label}
      </label>
      <FieldMessage id={messageId} error={error} hint={hint} />
    </div>
  );
}

type CheckboxGroupProps = Omit<FieldProps, 'children'> & {
  options: ReadonlyArray<{ value: string; label: string }>;
};

function CheckboxGroup({ name, label, hint, options }: CheckboxGroupProps) {
  const messageId = useId();
  const { field, fieldState } = useController({ name });
  const selected = field.value as string[];

  function toggle(value: string) {
    field.onChange(
      selected.includes(value) ? selected.filter((item) => item !== value) : [...selected, value],
    );
  }

  return (
    <fieldset className="mt-3.5 first:mt-0" aria-describedby={messageId}>
      <legend className="mb-1 text-sm font-bold">{label}</legend>
      <div className="grid gap-x-4 gap-y-1 sm:grid-cols-2">
        {options.map((option) => (
          <label key={option.value} className="flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              className="size-4 accent-brand"
              checked={selected.includes(option.value)}
              onChange={() => toggle(option.value)}
              onBlur={field.onBlur}
            />
            {option.label}
          </label>
        ))}
      </div>
      <FieldMessage id={messageId} error={fieldState.error?.message} hint={hint} />
    </fieldset>
  );
}

const PICKER_MAX_MATCHES = 8;

function normalizeForSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

/**
 * Chọn nhiều giá trị từ danh sách dài: gõ mã hoặc tên để tìm, bấm để thêm, mỗi giá trị đã chọn có nút Bỏ.
 * Dùng cho ô Quản lý (A12: một nhân viên có một hoặc nhiều Quản lý). Phải nằm trong Form.Field.
 */
function MultiPicker({ options, placeholder }: SelectProps & { placeholder: string }) {
  const field = use(FieldContext);
  if (!field) throw new Error('Form.MultiPicker phai nam trong Form.Field.');
  const { field: controller } = useController({ name: field.name });
  const [query, setQuery] = useState('');
  const selected = controller.value as string[];
  const labelOf = new Map(options.map((option) => [option.value, option.label]));
  const search = normalizeForSearch(query.trim());
  const matches = search
    ? options
        .filter(
          (option) =>
            !selected.includes(option.value) && normalizeForSearch(option.label).includes(search),
        )
        .slice(0, PICKER_MAX_MATCHES)
    : [];

  function add(value: string) {
    controller.onChange([...selected, value]);
    setQuery('');
  }

  return (
    <div>
      {selected.length > 0 ? (
        <ul className="mb-1.5 flex flex-wrap gap-1.5">
          {selected.map((value) => (
            <li
              key={value}
              className="flex items-center gap-1.5 rounded-md bg-brand-soft py-0.5 pr-1 pl-2 text-sm"
            >
              {labelOf.get(value) ?? 'Tài khoản không còn trong phạm vi'}
              <button
                type="button"
                onClick={() => controller.onChange(selected.filter((item) => item !== value))}
                className="rounded-sm px-1 font-bold text-brand hover:underline"
              >
                Bỏ
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <input
        ref={controller.ref}
        id={field.inputId}
        type="search"
        autoComplete="off"
        value={query}
        placeholder={placeholder}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => {
          // Enter trong ô tìm chọn kết quả đầu tiên, không gửi cả form.
          if (event.key !== 'Enter') return;
          event.preventDefault();
          const first = matches[0];
          if (first) add(first.value);
        }}
        onBlur={controller.onBlur}
        aria-invalid={field.hasError}
        aria-describedby={field.messageId}
        className={cn(
          'h-9.5 w-full rounded-md border bg-surface px-2.5',
          field.hasError ? 'border-danger' : 'border-input',
        )}
      />
      {search ? (
        <ul className="mt-1 max-h-64 overflow-y-auto rounded-md border border-input bg-surface">
          {matches.length === 0 ? (
            <li className="px-2.5 py-1.5 text-sm text-text-muted">Không tìm thấy</li>
          ) : (
            matches.map((option) => (
              <li key={option.value}>
                <button
                  type="button"
                  onClick={() => add(option.value)}
                  className="block w-full px-2.5 py-1.5 text-left hover:bg-brand-soft"
                >
                  {option.label}
                </button>
              </li>
            ))
          )}
        </ul>
      ) : null}
    </div>
  );
}

// Gửi form có từ 2 ô sai trở lên thì báo tóm tắt ở cuối form; ô sai đầu tiên được đưa con trỏ tới (D7).
function FormError() {
  const { state } = useFormShell();
  const { formState } = useFormContext();
  const invalidCount = Object.keys(formState.errors).length;
  if (state.formError) {
    return (
      <p role="alert" className="mt-3.5 rounded-md bg-danger-soft px-2.5 py-2 text-danger">
        {state.formError}
      </p>
    );
  }
  return formState.isSubmitted && invalidCount >= 2 ? (
    <p role="alert" className="mt-3.5 rounded-md bg-danger-soft px-2.5 py-2 text-danger">
      Có {invalidCount} ô chưa đúng, xem chữ đỏ dưới từng ô rồi gửi lại.
    </p>
  ) : null;
}

function Actions({ children }: { children: ReactNode }) {
  return <div className="mt-5 flex flex-wrap items-center gap-2">{children}</div>;
}

function Submit({ children }: { children: ReactNode }) {
  const { state, meta } = useFormShell();
  return (
    <button
      type="submit"
      form={meta.formId}
      disabled={state.isPending}
      className="h-9.5 rounded-md bg-brand px-4 font-bold text-primary-foreground hover:bg-brand-hover disabled:opacity-70"
    >
      {state.isPending ? 'Đang lưu...' : children}
    </button>
  );
}

export const Form = {
  Root,
  Field,
  Input,
  Textarea,
  DateInput: DateField,
  Select,
  MultiPicker,
  ChoiceSelect,
  CheckboxField,
  CheckboxGroup,
  Error: FormError,
  Actions,
  Submit,
};
