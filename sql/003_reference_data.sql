-- The nine facilities, the services each one offers and the starting crowd ranges.
-- If a facility's services change, change the website's list too.

insert into facilities (code, kind) values
    ('cdo-cho', 'health_center'),
    ('carmen-bhc', 'health_center'),
    ('jrbgh', 'hospital'),
    ('nmmc', 'hospital'),
    ('madonna', 'hospital'),
    ('st-francis', 'hospital'),
    ('ace', 'hospital'),
    ('cumc', 'hospital'),
    ('maria-reyna', 'hospital');

insert into crowd_ranges (kind, service, busy_from, very_busy_from) values
    ('health_center', 'consultation', 5, 13),
    ('health_center', 'prenatal', 4, 9),
    ('health_center', 'vaccination', 7, 16),
    ('health_center', 'dental', 3, 7),
    ('health_center', 'refill', 7, 16),
    ('health_center', 'lab', 5, 11),
    ('health_center', 'medcert', 6, 13),
    ('hospital', 'consultation', 15, 31),
    ('hospital', 'prenatal', 9, 19),
    ('hospital', 'vaccination', 11, 23),
    ('hospital', 'dental', 6, 13),
    ('hospital', 'refill', 16, 36),
    ('hospital', 'lab', 13, 26),
    ('hospital', 'medcert', 11, 23);

-- 41 rows. Every service starts as Unknown with no cutoff.
insert into service_status (facility, service)
select facility, unnest(services)
from (values
    ('jrbgh', array['consultation', 'prenatal', 'dental', 'refill', 'lab', 'medcert']),
    ('nmmc', array['consultation', 'prenatal', 'dental', 'refill', 'lab', 'medcert']),
    ('cdo-cho', array['consultation', 'prenatal', 'vaccination', 'dental']),
    ('carmen-bhc', array['consultation', 'prenatal', 'vaccination', 'dental']),
    ('madonna', array['consultation', 'prenatal', 'lab']),
    ('st-francis', array['consultation', 'vaccination', 'refill', 'lab']),
    ('ace', array['consultation', 'prenatal', 'dental', 'refill', 'lab']),
    ('cumc', array['consultation', 'prenatal', 'dental', 'refill', 'lab']),
    ('maria-reyna', array['consultation', 'prenatal', 'refill', 'lab'])
) as offered (facility, services);

insert into facility_details (facility) select code from facilities;
