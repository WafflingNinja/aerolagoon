-- Qualify the parameter because reports also has a target column.
do $$
declare definition text=pg_get_functiondef('public.moderate(text,text,text)'::regprocedure);
begin
 execute replace(definition,'set state=action,notes=detail where id=target::bigint','set state=action,notes=detail where id=moderate.target::bigint');
end $$;
